import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio'
import { File } from 'expo-file-system'
import { useEffect, useRef, useState } from 'react'
import { AppState, Pressable } from 'react-native'
import type { ChatLanguage } from '@web/api/guide'
import type { ChatText } from '@web/content/chat'
import { transcribe } from '../api'
import { c } from '../theme'
import { Icon } from '../ui'

export type MicState = 'idle' | 'recording' | 'working' | 'review' | 'failed' | 'unavailable'
const LONGEST_MS = 60_000

const wipe = (uri: string | null) => {
  try { if (uri) { const f = new File(uri); if (f.exists) f.delete() } } catch { /* already gone */ }
}

/** Optional voice input. Explicit start and stop; the words come back for the person to check and edit.
 *  The microphone is asked for only when this is pressed, and the recording is deleted straight away. */
export default function Mic({ t, language, onText, onState }: { t: ChatText; language: ChatLanguage; onText: (s: string) => void; onState: (s: MicState) => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const [state, setState] = useState<MicState>('idle')
  const live = useRef(true)
  const recording = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const to = (next: MicState) => { if (!live.current) return; setState(next); onState(next) }

  // Stops the microphone and returns the file, which the caller must delete.
  const halt = async () => {
    if (!recording.current) return null
    recording.current = false
    clearTimeout(timer.current)
    try { await recorder.stop() } catch { return null }
    await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined)
    return recorder.uri
  }
  const discard = () => { halt().then(wipe); to('idle') }

  // Closing the chat or leaving the app throws the recording away.
  useEffect(() => {
    live.current = true
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background') discard() })
    return () => { live.current = false; sub.remove(); halt().then(wipe, () => undefined) }
  }, [])

  const stop = async () => {
    const uri = await halt()
    if (!uri) return to('failed')
    to('working')
    try {
      const text = await transcribe(uri, language)
      if (!live.current) return
      if (text) { onText(text); to('review') } else to('failed')
    } catch { to('failed') } finally { wipe(uri) }
  }
  const start = async () => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync()
      if (!permission.granted) return to('unavailable')
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      await recorder.prepareToRecordAsync()
      if (!live.current) return
      recorder.record()
      recording.current = true
      timer.current = setTimeout(stop, LONGEST_MS)
      to('recording')
    } catch { to('failed') }
  }

  const on = state === 'recording'
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={on ? t.micStop : t.mic} accessibilityState={{ busy: state === 'working' }}
      disabled={state === 'working'} onPress={on ? stop : start}
      style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.redSoft : 'transparent', borderWidth: on ? 2 : 0, borderColor: c.red, opacity: state === 'working' ? 0.5 : 1 }}>
      <Icon name={on ? 'stop' : 'mic-outline'} color={on ? c.red : c.primary} />
    </Pressable>
  )
}
