import { router, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useState } from 'react'
import { AppState, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ChatProvider } from '../src/chat/Chat'
import { LangProvider, useLang } from '../src/lang'
import { appLock } from '../src/lock/device'
import { LockScreen } from '../src/lock/LockScreen'
import { useShake } from '../src/lock/useShake'
import { forget, lockNow, onLeaving, onLock, wipe } from '../src/quickExit'
import { c } from '../src/theme'

// 'checking': not yet known whether the app was left hidden. 'leaving': taken down while leaving quickly.
type Shown = 'checking' | 'open' | 'hidden' | 'leaving'

function Screens() {
  const { dark, still, prefs } = useLang()
  const [shown, setShown] = useState<Shown>('checking')

  useEffect(() => {
    appLock.isLocked().then((locked) => setShown(locked ? 'hidden' : 'open'), () => setShown('open'))
  }, [])
  // Taking all screens down drops typed text, chat messages and the unlocked record.
  useEffect(() => onLeaving(() => setShown('leaving')), [])
  useEffect(() => onLock(() => {
    setShown('hidden') // first, so that nothing stays visible while the rest is cleared
    wipe()
    appLock.hasPin().then((has) => { if (!has) forget() }, forget)
    appLock.setLocked(true).catch(() => undefined)
  }), [])

  // If the app is still here, or is opened again, start from Home.
  useEffect(() => {
    if (shown !== 'leaving') return
    const back = () => setShown('open')
    const timer = setTimeout(back, 1500)
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') back() })
    return () => { clearTimeout(timer); sub.remove() }
  }, [shown])

  const shake = useCallback(() => lockNow(), [])
  useShake(prefs.shakeLock && shown === 'open', prefs.shakeLevel, shake)

  const open = () => {
    appLock.setLocked(false).catch(() => undefined)
    setShown('open')
    // After hiding, come back to Home and not to the page she was on.
    setTimeout(() => { if (router.canDismiss()) router.dismissAll(); router.replace('/') }, 0)
  }

  if (shown === 'hidden') return <><StatusBar style="dark" /><LockScreen onOpen={open} /></>
  if (shown !== 'open') return <View style={{ flex: 1, backgroundColor: c.bg }} />
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ChatProvider>
        <Stack screenOptions={{ headerShown: false, animation: still ? 'none' : 'default', contentStyle: { backgroundColor: c.bg } }} />
      </ChatProvider>
    </>
  )
}

export default function Root() {
  return (
    <SafeAreaProvider>
      <LangProvider>
        <Screens />
      </LangProvider>
    </SafeAreaProvider>
  )
}
