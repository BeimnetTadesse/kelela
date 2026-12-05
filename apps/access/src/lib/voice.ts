// Browsers do not say whether a voice is a woman's or a man's, so we go by the names the common systems use.
// In order of preference: natural-sounding voices first, the older robotic ones (Flo, Sandy, Shelley, Kathy) last.
const WOMEN = [
  /mekdes/, /aria|jenny|sonia|libby/, /samantha/, /google uk english female|google us english/, /\bava\b|allison|susan|serena/,
  /karen|moira|tessa|fiona|victoria|veena|kate|martha|catherine|hazel|zira/, /female/, /flo|sandy|shelley|kathy/,
]
const MAN = /\bmale\b|daniel|alex|fred|david|\bmark\b|george|\bguy\b|\bryan\b|ameha|thomas|rishi|aaron|arthur|gordon|reed|rocko|eddy|grandpa|ralph|albert|junior/i

/** The best voice for a language: a known woman's voice, else one not known to be a man's, else any. */
export function pickVoice<V extends { name: string; lang: string }>(voices: V[], lang: string): V | undefined {
  const same = voices.filter((v) => v.lang.toLowerCase().startsWith(lang))
  for (const re of WOMEN) {
    const found = same.find((v) => re.test(v.name.toLowerCase()))
    if (found) return found
  }
  return same.find((v) => !MAN.test(v.name)) ?? same[0]
}

// Audio made by the server, kept here so that closing the chat can silence it.
let playing: HTMLAudioElement | null = null
let generation = 0

/** Stop anything being read aloud, including audio still on its way. */
export function stopReading(): void {
  generation += 1
  playing?.pause()
  playing = null
  window.speechSynthesis?.cancel()
}
export const readingGeneration = () => generation
export function holdAudio(audio: HTMLAudioElement): void { playing = audio }

/** The server reads at most 3000 characters: cut a longer answer at the end of a sentence. */
export function forReading(text: string, limit = 3000): string {
  const plain = text.replace(/\*\*|^\s*[-•*]\s+/gm, '').trim()
  if (plain.length <= limit) return plain
  const head = plain.slice(0, limit)
  const end = Math.max(...['።', '. ', '? ', '! ', '\n'].map((mark) => head.lastIndexOf(mark)))
  return end > limit / 2 ? head.slice(0, end + 1) : head
}
