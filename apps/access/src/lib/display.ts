// Display helper: sample records carry the word FICTIONAL in their stored names (a data-safety rule on
// the server). The survivor-facing pages show a plain "Sample entry" badge instead of repeating it.
export const plain = (s: string | null | undefined): string => (s ?? '').replace(/\bFICTIONAL\s*/g, '').replace(/\s{2,}/g, ' ').trim()
