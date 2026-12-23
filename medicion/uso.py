#!/usr/bin/env python3
"""Estadísticas de tu uso real de Claude Code, sin gastar límite.

Lee el historial que Claude Code guarda en ~/.claude/projects (no envía nada a
ningún sitio) y compara las sesiones con y sin el plugin. El informe solo lleva
números: ni textos, ni nombres de proyectos, ni rutas.

Uso:  python3 uso.py [--dias N]
"""
import argparse, collections, datetime, json, pathlib

# $ por millón de tokens: entrada, escritura de caché 5 min, escritura 1 h,
# lectura de caché, salida. platform.claude.com/docs/en/about-claude/pricing (dic 2026)
PRECIOS = {
    "claude-fable-5-2": (8, 10, 16, 0.20, 40),
    "claude-fable-5-1": (10, 12.5, 20, 0.25, 50),
    "claude-fable-5": (10, 12.5, 20, 1, 50),
    "claude-opus-5-6": (4, 5, 8, 0.20, 20),
    "claude-opus-5-5": (4, 5, 8, 0.20, 20),
    "claude-opus-5": (5, 6.25, 10, 0.50, 25),
    "claude-opus-4-8": (5, 6.25, 10, 0.50, 25),
    "claude-sonnet-5-6": (2, 2.5, 4, 0.10, 10),
    "claude-sonnet-5-5": (2, 2.5, 4, 0.10, 10),
    "claude-sonnet-5": (2, 2.5, 4, 0.20, 10),
    "claude-haiku-5-5": (0.10, 0.125, 0.20, 0.01, 0.50),
    "claude-haiku-4-5": (1, 1.25, 2, 0.10, 5),
}
MARCAS = ("estira-el-chicle:", "ahorro:")  # agentes que anuncia el plugin


def precio(modelo):
    for nombre in sorted(PRECIOS, key=len, reverse=True):
        resto = modelo[len(nombre):]
        # admite el id con fecha (-20261001), pero no otra versión (-5-9)
        if modelo.startswith(nombre) and (not resto or (resto[0] == "-" and len(resto) == 9)):
            return PRECIOS[nombre]
    return None


def coste(modelo, u):
    p = precio(modelo)
    if p is None:
        return None
    entrada = u.get("input_tokens") or 0
    leida = u.get("cache_read_input_tokens") or 0
    escrita = u.get("cache_creation_input_tokens") or 0
    una_hora = (u.get("cache_creation") or {}).get("ephemeral_1h_input_tokens") or 0
    if modelo.startswith("claude-haiku-5-5") and entrada + leida + escrita > 100_000:
        p = tuple(x * 5 for x in p)
    total = (entrada * p[0] + (escrita - una_hora) * p[1] + una_hora * p[2]
             + leida * p[3] + (u.get("output_tokens") or 0) * p[4]) / 1e6
    return total * 2 if u.get("speed") == "fast" else total


def es_mensaje_tuyo(d):
    if d.get("type") != "user" or d.get("isMeta") or d.get("isSidechain"):
        return False
    if d.get("isCompactSummary") or "toolUseResult" in d:
        return False
    origen = (d.get("origin") or {}).get("kind")
    if origen and origen != "human":
        return False
    c = (d.get("message") or {}).get("content")
    if isinstance(c, list):
        c = " ".join(b.get("text", "") for b in c if b.get("type") == "text")
    return bool(c) and not c.startswith(("<task-notification", "<local-command", "[Request interrupted"))


def leer(carpeta, desde):
    respuestas, mensajes, activado = {}, {}, {}
    for ruta in sorted(carpeta.rglob("*.jsonl")):
        partes = ruta.relative_to(carpeta).parts
        sesion = partes[1].removesuffix(".jsonl") if len(partes) > 1 else ruta.stem
        ayudante = "subagents" in partes
        with ruta.open(errors="replace") as f:
            for linea in f:
                try:
                    d = json.loads(linea)
                except ValueError:
                    continue
                if not isinstance(d, dict):
                    continue
                cuando = d.get("timestamp") or ""
                adjunto = d.get("attachment") or {}
                if adjunto.get("type") == "agent_listing_delta":
                    if any(m in json.dumps(adjunto.get("addedTypes")) for m in MARCAS):
                        activado[sesion] = min(cuando, activado.get(sesion, cuando))
                if cuando < desde:
                    continue
                if d.get("type") == "assistant":
                    msg = d.get("message") or {}
                    u, modelo = msg.get("usage"), msg.get("model")
                    if u and modelo and modelo != "<synthetic>":
                        # una respuesta ocupa varias líneas y las bifurcaciones la copian
                        clave = msg.get("id") or d.get("uuid")
                        antes = respuestas.get(clave)
                        if not antes or (u.get("output_tokens") or 0) >= (antes[3].get("output_tokens") or 0):
                            respuestas[clave] = (sesion, cuando, modelo, u, ayudante)
                elif not ayudante and es_mensaje_tuyo(d):
                    mensajes[d.get("uuid")] = (sesion, cuando)
    return respuestas.values(), mensajes.values(), activado


def informe(respuestas, mensajes, activado):
    grupo = lambda s, t: "con" if s in activado and t >= activado[s] else "sin"
    g = {k: {"mensajes": 0, "sesiones": set(), "respuestas": 0, "ayudantes": 0,
             "coste": 0.0, "salida": 0, "modelos": collections.Counter(),
             "gasto": collections.Counter()} for k in ("sin", "con")}
    sin_precio = collections.Counter()
    for s, t in mensajes:
        g[grupo(s, t)]["mensajes"] += 1
    for s, t, modelo, u, ayudante in respuestas:
        c = coste(modelo, u)
        if c is None:
            sin_precio[modelo] += 1
            continue
        x = g[grupo(s, t)]
        x["sesiones"].add(s)
        x["respuestas"] += 1
        x["ayudantes"] += ayudante
        x["coste"] += c
        x["salida"] += u.get("output_tokens") or 0
        x["modelos"][modelo] += 1
        x["gasto"][modelo] += c

    def por(x, campo, divisor, formato):
        n = x[divisor]
        return formato.format(x[campo] / n) if n else "—"

    s, c = g["sin"], g["con"]
    filas = [
        ("Sesiones", len(s["sesiones"]), len(c["sesiones"])),
        ("Mensajes tuyos", s["mensajes"], c["mensajes"]),
        ("Respuestas del modelo", s["respuestas"], c["respuestas"]),
        ("de ellas, de ayudantes", s["ayudantes"], c["ayudantes"]),
        ("Coste estimado", f"{s['coste']:.2f} $", f"{c['coste']:.2f} $"),
        ("Coste por mensaje tuyo", por(s, "coste", "mensajes", "{:.3f} $"), por(c, "coste", "mensajes", "{:.3f} $")),
        ("Coste por respuesta", por(s, "coste", "respuestas", "{:.4f} $"), por(c, "coste", "respuestas", "{:.4f} $")),
        ("Tokens de salida por respuesta", por(s, "salida", "respuestas", "{:.0f}"), por(c, "salida", "respuestas", "{:.0f}")),
    ]
    out = ["# Mi uso de Claude Code", "",
           f"Generado el {datetime.date.today()} a partir del historial de este equipo.", "",
           "| | Sin el plugin | Con el plugin |", "|---|---:|---:|"]
    out += [f"| {a} | {b} | {d} |" for a, b, d in filas]
    out += ["", "## Reparto por modelo (% de respuestas · % del coste)", "",
            "| Modelo | Sin el plugin | Con el plugin |", "|---|---:|---:|"]

    def parte(x, m):
        if not x["respuestas"] or not x["coste"]:
            return "—"
        return f"{100 * x['modelos'][m] / x['respuestas']:.0f} % · {100 * x['gasto'][m] / x['coste']:.0f} %"

    for m in sorted(set(s["modelos"]) | set(c["modelos"])):
        out.append(f"| {m} | {parte(s, m)} | {parte(c, m)} |")
    if sin_precio:
        out += ["", "Sin precio conocido (no cuentan): " + ", ".join(f"{m} ({n})" for m, n in sin_precio.items())]
    out += ["", "**Cómo leerlo.** Es el precio a tarifa de API, no el porcentaje de tu límite. "
            "«Con» y «sin» son épocas y tareas distintas, así que la diferencia orienta pero no demuestra "
            "cuánto ahorra el plugin. Cuantos más mensajes haya en las dos columnas, más fiable."]
    return "\n".join(out) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dias", type=int, help="solo los últimos N días")
    ap.add_argument("--carpeta", type=pathlib.Path, default=pathlib.Path.home() / ".claude" / "projects")
    args = ap.parse_args()
    desde = ""
    if args.dias:
        desde = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=args.dias)).isoformat()
    texto = informe(*leer(args.carpeta, desde))
    destino = pathlib.Path(__file__).with_name("mi-uso.md")
    destino.write_text(texto, encoding="utf-8")
    print(texto + f"\nGuardado en {destino}")


if __name__ == "__main__":
    main()
