// Versiones y rutas: lo que se decide para avisar de una actualización, sin tocar la sesión.

/** Solo tres números: nada más de lo que llegue de fuera se acepta. */
const VERSION = /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/

export const esVersion = (v: unknown): v is string => typeof v === 'string' && VERSION.test(v)

export function mayor(a: string, b: string): boolean {
  const [x, y] = [a, b].map(v => v.split('.').map(Number))
  const i = x!.findIndex((n, j) => n !== y![j])
  return i >= 0 && x![i]! > y![i]!
}

/** La versión de un `plugin.json`; `undefined` si no se puede leer o no es válida. */
export function versionDe(contenido: string): string | undefined {
  try {
    const { version } = JSON.parse(contenido) as { version?: unknown }
    return esVersion(version) ? version : undefined
  } catch {
    return undefined
  }
}

/** El marketplace, si la carpeta del plugin es `…/plugins/cache/<marketplace>/estira-el-chicle/<versión>`. */
export function mercadoDe(root: string): string | undefined {
  return /[\\/]plugins[\\/]cache[\\/]([A-Za-z0-9][A-Za-z0-9_.-]*)[\\/]estira-el-chicle[\\/][^\\/]+[\\/]?$/.exec(root)?.[1]
}
