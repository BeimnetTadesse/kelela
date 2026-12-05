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
