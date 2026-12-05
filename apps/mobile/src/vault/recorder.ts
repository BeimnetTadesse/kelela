// Audio the survivor chooses to record, and playing it back. It lives outside the screens on purpose: if the screen
// goes away (hide, shake, leaving, another app, screen off) the microphone stops at once and what was recorded is
// still saved, encrypted. Nothing is ever recorded without a press on "Record".
import { AudioModule, createAudioPlayer, RecordingPresets, setAudioModeAsync, type AudioPlayer, type AudioRecorder } from 'expo-audio'
import { Directory, File, Paths } from 'expo-file-system'
import { AppState, Platform } from 'react-native'
import { onQuickExit } from '../quickExit'
import type { Fields } from './core'
import { vault } from './device'

export const LONGEST_MS = 10 * 60_000
const options = {
  extension: '.m4a', sampleRate: 44100, numberOfChannels: 1, bitRate: 64000, isMeteringEnabled: false,
  ...(Platform.OS === 'ios' ? RecordingPresets.HIGH_QUALITY.ios : RecordingPresets.HIGH_QUALITY.android),
}

export type Recording = { startedAt: number } | null
type Active = { recorder: AudioRecorder; key: string; fields: Fields; startedAt: number; timer: ReturnType<typeof setTimeout> }
let active: Active | null = null
let generation = 0 // a hide that arrives while the microphone is still starting must cancel the start
const watchers = new Set<(r: Recording, saved?: boolean) => void>()
const tell = (saved?: boolean) => watchers.forEach((w) => w(active && { startedAt: active.startedAt }, saved))
export function watchRecording(w: (r: Recording, saved?: boolean) => void) {
  watchers.add(w)
  return () => { watchers.delete(w) }
}

const erase = (uri: string | null | undefined) => {
  try { if (uri) { const f = new File(uri); if (f.exists) f.delete() } } catch { /* already gone */ }
}

export async function startRecording(key: string, fields: Fields): Promise<'started' | 'refused' | 'cancelled'> {
  if (active) return 'started'
  const permission = await AudioModule.requestRecordingPermissionsAsync()
  if (!permission.granted) return 'refused'
  // Counted from here: the permission question itself can look like leaving the app.
  const mine = ++generation
  stopPlaying()
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
  const recorder = new AudioModule.AudioRecorder(options)
  await recorder.prepareToRecordAsync()
  if (mine !== generation || AppState.currentState !== 'active') { recorder.release(); return 'cancelled' }
  recorder.record()
  active = { recorder, key, fields, startedAt: Date.now(), timer: setTimeout(() => { finishRecording() }, LONGEST_MS) }
  tell()
  return 'started'
}

/** Stops the microphone and, unless discarded, saves the recording encrypted. The temporary file is deleted. */
async function end(keep: boolean): Promise<void> {
  generation += 1
  const now = active
  if (!now) return
  active = null
  clearTimeout(now.timer)
  let saved = false
  let uri: string | null = null
  try {
    await now.recorder.stop()
    uri = now.recorder.uri
    await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined)
    if (keep && uri) {
      await vault.add(now.key, now.fields, { mime: 'audio/mp4', data: await new File(uri).bytes() })
      saved = true
    }
  } catch {
    saved = false
  } finally {
    erase(uri)
    now.recorder.release()
    tell(keep ? saved : undefined)
  }
}
export const finishRecording = () => end(true)
export const discardRecording = () => end(false)

// Playing needs a readable copy for a moment. It is deleted as soon as playing stops.
let playing: { player: AudioPlayer; file: File } | null = null
export async function play(key: string, id: string) {
  stopPlaying()
  const file = new File(Paths.cache, `play-${id}.m4a`)
  await file.write(await vault.picture(key, id))
  const player = createAudioPlayer(file.uri)
  playing = { player, file }
  player.play()
}
export function stopPlaying() {
  if (!playing) return
  const { player, file } = playing
  playing = null
  try { player.pause(); player.remove() } catch { /* already released */ }
  erase(file.uri)
}

/** Removes readable copies that could be left behind if the phone closed the app in the middle of something. */
export function sweepTemporary() {
  if (active || playing) return
  try {
    const recordings = new Directory(Paths.cache, 'Audio')
    if (recordings.exists) recordings.delete()
    for (const item of new Directory(Paths.cache).list()) if (item instanceof File && item.name.startsWith('play-')) item.delete()
  } catch { /* nothing to remove */ }
}

onQuickExit(() => { stopPlaying(); finishRecording() })
AppState.addEventListener('change', (state) => { if (state === 'background') { stopPlaying(); finishRecording() } })
