import { Accelerometer } from 'expo-sensors'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { shakeDetector, type Level } from './core'

/** Watches for a shake only while the app is open on screen. Movement readings are not stored or sent. */
export function useShake(on: boolean, level: Level, onShake: () => void) {
  useEffect(() => {
    if (!on) return
    let sub: { remove(): void } | null = null
    const stop = () => { sub?.remove(); sub = null }
    const start = () => {
      stop()
      const feed = shakeDetector(level)
      Accelerometer.setUpdateInterval(40)
      sub = Accelerometer.addListener(({ x, y, z }) => { if (feed(x, y, z, Date.now())) onShake() })
    }
    if (AppState.currentState === 'active') start()
    const state = AppState.addEventListener('change', (s) => (s === 'active' ? start() : stop()))
    return () => { stop(); state.remove() }
  }, [on, level, onShake])
}
