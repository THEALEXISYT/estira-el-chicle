#!/usr/bin/env python3
"""Compara el mismo trabajo sin y con el plugin. Gasta de tu límite.
Compares the same tasks without and with the plugin. It uses your quota.
Uso / usage: python3 -I medicion/medir.py [repeticiones]"""
import glob, json, os, shutil, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLUGIN = os.path.join(RAIZ, 'estira-el-chicle')
BASE = 'opus'  # modelo de partida en los dos casos / starting model in both cases
TAREAS = {
    'saludo': 'gracias, todo bien',
    'explicar': 'Explica en 5 líneas qué hace hooks/register.tsx',
    'buscar': 'Haz una lista de todas las órdenes de /chicle y en qué archivo se procesa cada una',
    'programar': 'Escribe (sin guardarla) una función TypeScript que valide un NIF español, con 3 ejemplos',
}


def binario():
    apps = sorted(glob.glob(os.path.expanduser('~/Library/Application Support/Claude/claude-code/*/*/claude.app/Contents/MacOS/claude')))
    return shutil.which('claude') or (apps[-1] if apps else sys.exit('No encuentro claude'))


def ejecuta(claude, tarea, con_plugin, carpeta):
    orden = [claude, '-p', tarea, '--model', BASE, '--setting-sources', 'project', '--output-format', 'json',
             '--allowedTools', 'Read,Grep,Glob,Agent']
    if con_plugin:
        orden += ['--plugin-dir', PLUGIN]
    r = subprocess.run(orden, cwd=carpeta, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=600)
    try:
        d = json.loads(r.stdout)
    except ValueError:
        sys.exit(f'Respuesta no válida: {r.stdout[:300]} {r.stderr[:300]}')
    if d.get('is_error'):
        if 'logged in' in str(d.get('result')):
            sys.exit(f'Primero inicia sesión, una sola vez:\n  "{claude}" /login')
        sys.exit(f'Error: {d.get("result")}')
    uso = d.get('modelUsage', {})
    return d.get('total_cost_usd', 0), sum(m['outputTokens'] for m in uso.values()), sorted(uso)


def main():
    veces = int(sys.argv[1]) if len(sys.argv) > 1 else 2
    claude = binario()
    filas, total = [], [0, 0]
    with tempfile.TemporaryDirectory() as tmp:
        carpeta = shutil.copytree(PLUGIN, os.path.join(tmp, 'proyecto'))
        for nombre, tarea in TAREAS.items():
            medias = []
            for con in (False, True):
                datos = [ejecuta(claude, tarea, con, carpeta) for _ in range(veces)]
                coste = sum(x[0] for x in datos) / veces
                salida = sum(x[1] for x in datos) / veces
                modelos = ', '.join(sorted({m for x in datos for m in x[2]}))
                medias.append((coste, salida, modelos))
                total[con] += coste
                print(f'{nombre:10} {"con" if con else "sin"}  ${coste:.4f}  {modelos}', flush=True)
            (cs, ss, ms), (cc, sc, mc) = medias
            filas.append(f'| {nombre} | ${cs:.4f} · {ss:.0f} | ${cc:.4f} · {sc:.0f} | {ms} → {mc} |')
    cambio = (total[1] - total[0]) / total[0] * 100
    texto = '\n'.join([
        f'Partiendo de `{BASE}`, {veces} repeticiones por tarea. Coste estimado a precio de API (no es el % de tu límite) · tokens de salida.',
        '', '| Tarea | Sin plugin | Con plugin | Modelos |', '|---|---|---|---|', *filas, '',
        f'**Total: ${total[0]:.4f} sin · ${total[1]:.4f} con ({cambio:+.0f} %).**',
        'Muestra pequeña: es orientativa. No mide la calidad de las respuestas.', ''])
    with open(os.path.join(RAIZ, 'medicion', 'resultado.md'), 'w') as f:
        f.write(texto)
    print('\n' + texto)


if __name__ == '__main__':
    main()
