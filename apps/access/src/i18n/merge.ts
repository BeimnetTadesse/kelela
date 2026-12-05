// Overlay a (possibly partial) translation on the English source. Anything not translated falls
// back to English, so a missing key can never show a blank or a key name.
export type DeepPartial<T> = T extends (...a: never[]) => unknown ? T : T extends readonly unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function merge<T>(base: T, over?: DeepPartial<T>): T {
  if (over === undefined || over === null) return base
  if (!isObj(base) || !isObj(over)) return over as unknown as T
  const out: Record<string, unknown> = { ...base }
  for (const k of Object.keys(over)) out[k] = merge((base as Record<string, unknown>)[k], (over as Record<string, unknown>)[k] as never)
  return out as T
}
