// Colours and reading preferences. `c` and `look` are changed in place by applyLook, and style sheets made with
// themed() are rebuilt the next time they are read.
const light = {
  // Same mint look as the website (apps/access/src/theme-mint.css).
  bg: '#f0faf8', card: '#ffffff', tint: '#d9f3ee', tintSoft: '#eefaf8', line: '#d6e9e5', field: '#7b9b96',
  primary: '#12726a', primaryDark: '#15756c', onPrimary: '#ffffff', heading: '#1f3735', text: '#203230', muted: '#4d6562',
  red: '#c81016', redSoft: '#fdecec', amberSoft: '#fff5e8', amberLine: '#f4d6a8', amberText: '#4a2d06',
}
type Palette = typeof light
const dark: Palette = {
  bg: '#0d1514', card: '#172321', tint: '#1d3a36', tintSoft: '#132624', line: '#2c4440', field: '#6f918b',
  primary: '#6fd3c6', primaryDark: '#8fe0d5', onPrimary: '#06201d', heading: '#eef7f5', text: '#e2efec', muted: '#a9c2be',
  red: '#d9262c', redSoft: '#3a1a1b', amberSoft: '#33270f', amberLine: '#6d5420', amberText: '#ffe2ad',
}
// Stronger text and edges.
const lightContrast: Partial<Palette> = { bg: '#ffffff', line: '#3d5c58', field: '#1f3735', primary: '#064b45', primaryDark: '#064b45', heading: '#000000', text: '#000000', muted: '#142624', red: '#9c0006' }
const darkContrast: Partial<Palette> = { bg: '#000000', card: '#000000', line: '#a9c2be', field: '#ffffff', primary: '#9ff5e8', heading: '#ffffff', text: '#ffffff', muted: '#e2efec' }

export const c: Palette = { ...light }
export const look = { dark: false, scale: 1, bold: false, version: 0 }
export const serif = 'serif'

export function applyLook(next: { dark: boolean; contrast: boolean; scale: number; bold: boolean }) {
  Object.assign(c, next.dark ? dark : light, next.contrast ? (next.dark ? darkContrast : lightContrast) : {})
  Object.assign(look, { dark: next.dark, scale: next.scale, bold: next.bold, version: look.version + 1 })
}

export function themed<S extends object>(make: () => S): S {
  let made: S | undefined
  let at = -1
  return new Proxy({} as S, {
    get: (_, name) => {
      if (at !== look.version) { made = make(); at = look.version }
      return made![name as keyof S]
    },
  })
}
