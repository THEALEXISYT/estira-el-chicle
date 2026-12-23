/** Sin tildes y en minúsculas, para comparar lo que escribe la gente. */
export const llano = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const escapa = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Sustituye los huecos `{nombre}`; los que no se conocen se dejan. */
export const rellena = (plantilla: string, valores: Record<string, string>) => plantilla.replace(/\{(\w+)\}/g, (hueco, clave: string) => valores[clave] ?? hueco)
