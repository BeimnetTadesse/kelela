import { BackHandler, Linking } from 'react-native'

export const EXIT_SITE = 'https://www.pinterest.com/'

type Fn = () => void
const lists = { wipe: [] as Fn[], forget: [] as Fn[], leave: [] as Fn[], lock: [] as Fn[] }
const listen = (list: keyof typeof lists) => (fn: Fn) => {
  lists[list].push(fn)
  return () => { lists[list] = lists[list].filter((x) => x !== fn) }
}
const run = (list: keyof typeof lists) => [...lists[list]].forEach((fn) => fn())

/** What is on screen or unlocked: cleared when she leaves quickly and when the app is hidden. */
export const onQuickExit = listen('wipe')
/** What connects her to a request already sent: cleared when she leaves, and when hidden with no PIN to protect it. */
export const onForget = listen('forget')
export const onLeaving = listen('leave')
export const onLock = listen('lock')

/** Hide behind the game screen at once, without leaving the app. */
export const lockNow = () => run('lock')
export const wipe = () => run('wipe')
export const forget = () => run('forget')

/** Lock and clear first, then show another website and close the app. It cannot remove the app from recents on every phone. */
export async function quickExit() {
  wipe()
  forget()
  run('leave') // takes every screen down, so that opening the app again starts at Home
  // Give the screens a moment to be taken down before the app closes.
  await new Promise((done) => setTimeout(done, 60))
  try {
    await Linking.openURL(EXIT_SITE)
  } finally {
    BackHandler.exitApp()
  }
}
