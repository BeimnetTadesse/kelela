import { useEffect, useRef, useState } from 'react'
import { transcribe, type ChatLanguage } from '../api/guide'
import type { ChatText } from '../content/chat'
import { pickVoice } from '../lib/voice'

/** Optional microphone. Explicit start and stop; the words come back for the person to check and edit. */
export function MicButton({ t, language, onText, active = true }: { t: ChatText; language: ChatLanguage; onText: (s: string) => void; active?: boolean }) {
  const [state, setState] = useState<'idle' | 'recording' | 'working' | 'review' | 'failed'>('idle')
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const live = useRef(active)
  // Closing the chat or leaving the screen stops the microphone and throws the recording away.
  const discard = () => {
    const r = rec.current
    if (r?.state !== 'recording') return
    r.onstop = () => r.stream.getTracks().forEach((tr) => tr.stop())
    r.stop()
    chunks.current = []
    setState('idle')
  }
  useEffect(() => {
    live.current = active
    if (!active) discard()
    return () => { live.current = false; discard() }
  }, [active])
  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  // A small button for the composer row; its messages take their own line underneath.
  if (!supported) return <p className="order-last w-full text-xs text-slate-600">{t.micUnavailable}</p>

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!live.current) { stream.getTracks().forEach((tr) => tr.stop()); return }
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop()) // release the microphone at once
        setState('working')
        try {
          const text = await transcribe(new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' }), language)
          chunks.current = []
          if (text) { onText(text); setState('review') } else setState('failed')
        } catch { chunks.current = []; setState('failed') }
      }
      rec.current = mr
      mr.start()
      setState('recording')
    } catch { setState('failed') }
  }
  const stop = () => rec.current?.state === 'recording' && rec.current.stop()

  const recording = state === 'recording'
  const label = recording ? t.micStop : t.mic
  return (
    <>
      <button
        type="button" onClick={recording ? stop : start} disabled={state === 'working'} aria-label={label} title={label}
        className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border disabled:opacity-50 ${recording ? 'border-2 border-red-700 bg-red-50 text-red-800' : 'border-slate-300 bg-white text-teal-900 hover:border-teal-800'}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          {recording ? <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /> : <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />}
        </svg>
      </button>
      <p aria-live="polite" className="order-last w-full text-xs text-slate-600 empty:hidden">
        {state === 'working' && t.micWorking}{state === 'review' && t.micReview}{state === 'failed' && t.micFailed}
      </p>
    </>
  )
}

/** Optional read-aloud with the browser's own voices, a woman's voice where the device has one. Offered only when a voice for that language exists. Never plays by itself. */
export function ListenButton({ t, text, lang }: { t: ChatText; text: string; lang: 'en' | 'am' }) {
  const [playing, setPlaying] = useState(false)
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  // Some browsers load their voice list after the page does.
  const [voices, setVoices] = useState(() => synth?.getVoices() ?? [])
  useEffect(() => {
    const load = () => setVoices(synth?.getVoices() ?? [])
    synth?.addEventListener?.('voiceschanged', load)
    return () => synth?.removeEventListener?.('voiceschanged', load)
  }, [synth])
  const voice = pickVoice(voices, lang)
  if (!synth || !voice) return <p className="text-xs text-slate-500">{t.noVoice}</p>
  const toggle = () => {
    if (playing) { synth.cancel(); setPlaying(false); return }
    const u = new SpeechSynthesisUtterance(text.replace(/\*\*|^\s*[-•*]\s+/gm, ''))
    u.voice = voice; u.lang = voice.lang
    u.onend = u.onerror = () => setPlaying(false)
    synth.cancel(); synth.speak(u); setPlaying(true)
  }
  return <button type="button" onClick={toggle} className="min-h-11 text-sm text-teal-800 underline">{playing ? t.stopListening : t.listen}</button>
}
