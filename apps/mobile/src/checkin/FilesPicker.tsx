import { useEffect, useState } from 'react'
import { AppState, TextInput, View } from 'react-native'
import type { checkinText } from '../strings'
import type { Entry } from '../vault/core'
import { vault } from '../vault/device'
import { Button, Chip, Muted, T, s } from '../ui'
import { MOST_BYTES } from './core'
import { filesOf } from './evidence'

type Words = ReturnType<typeof checkinText>
export type Chosen = { id: string; label: string }

export const labelOf = (e: Entry, w: Words) =>
  [e.picture?.mime.startsWith('audio') ? w.audio : w.picture, new Date(e.addedAt).toLocaleString(), e.what.slice(0, 30)].filter(Boolean).join(' · ')

/** Her record PIN, checked by the locked record itself, so wrong tries are slowed down the same way. */
export function Pin({ w, button, onKey }: { w: Words; button: string; onKey: (key: string) => Promise<void> }) {
  const [pin, setPin] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    if (busy || !pin) return
    setBusy(true); setNote('')
    try {
      if (!(await vault.hasPin())) return setNote(w.noRecord)
      const result = await vault.unlock(pin)
      setPin('')
      if (!result.ok) return setNote(result.waitSeconds ? w.wait(result.waitSeconds) : w.wrongPin)
      await onKey(result.key)
    } catch {
      setNote(w.failed)
    } finally {
      setBusy(false)
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <T style={s.strong}>{w.pin}</T>
      <TextInput style={s.input} accessibilityLabel={w.pin} value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad"
        autoComplete="off" importantForAutofill="no" maxLength={12} />
      {note ? <T accessibilityRole="alert">{note}</T> : null}
      <Button kind="secondary" icon="lock-open-outline" title={button} disabled={busy || !pin} onPress={go} />
    </View>
  )
}

export function ChooseFiles({ w, chosen, onChosen }: { w: Words; chosen: Chosen[]; onChosen: (c: Chosen[]) => void }) {
  const [entries, setEntries] = useState<Entry[]>() // held only while she is choosing
  const [picked, setPicked] = useState<string[]>([])
  const size = (entries ?? []).filter((e) => picked.includes(e.id)).reduce((sum, e) => sum + e.picture!.size, 0)

  if (!entries) {
    return (
      <View style={{ gap: 8 }}>
        {chosen.map((c) => <T key={c.id}>• {c.label}</T>)}
        {chosen.length ? <Button kind="secondary" title={w.removeFiles} onPress={() => onChosen([])} /> : null}
        <Muted>{w.chooseHelp}</Muted>
        <Pin w={w} button={w.openRecord} onKey={async (key) => { setPicked(chosen.map((c) => c.id)); setEntries(await filesOf(key)) }} />
      </View>
    )
  }
  return (
    <View style={{ gap: 8 }}>
      {entries.length ? null : <T>{w.noFiles}</T>}
      {entries.map((e) => {
        const on = picked.includes(e.id)
        return <Chip key={e.id} title={`${on ? '☑' : '☐'} ${labelOf(e, w)}`} selected={on}
          onPress={() => setPicked((p) => (on ? p.filter((id) => id !== e.id) : [...p, e.id]))} />
      })}
      {size > MOST_BYTES ? <T accessibilityRole="alert">{w.tooBig}</T> : null}
      <Button title={w.useFiles(picked.length)} disabled={size > MOST_BYTES}
        onPress={() => { onChosen(entries.filter((e) => picked.includes(e.id)).map((e) => ({ id: e.id, label: labelOf(e, w) }))); setEntries(undefined) }} />
    </View>
  )
}

const kb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`

/** At send time: after her PIN, one file at a time by picture message, or all of them by email. */
export function SendFiles({ w, ids, email, onText, onEmail }: {
  w: Words; ids: string[]; email?: string; onText: (key: string, id: string) => Promise<void>; onEmail: (key: string) => Promise<void>
}) {
  const [open, setOpen] = useState<{ key: string; entries: Entry[] }>()
  const [failed, setFailed] = useState(false)
  // Locks again after sending, and as soon as she leaves the app.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'background') setOpen(undefined) })
    return () => sub.remove()
  }, [])
  const send = (fn: (key: string) => Promise<void>) => async () => {
    const key = open!.key
    setOpen(undefined)
    await fn(key).catch(() => setFailed(true))
  }

  if (!open) {
    return (
      <View style={{ gap: 8 }}>
        {failed ? <T accessibilityRole="alert">{w.failed}</T> : null}
        <Muted>{w.sendFilesHelp}</Muted>
        <Pin w={w} button={w.showFiles} onKey={async (key) => { setFailed(false); setOpen({ key, entries: (await filesOf(key)).filter((e) => ids.includes(e.id)) }) }} />
      </View>
    )
  }
  return (
    <View style={{ gap: 8 }}>
      {open.entries.length < ids.length ? <T>{open.entries.length ? w.someGone(ids.length - open.entries.length) : w.filesGone}</T> : null}
      {open.entries.length ? <Muted>{w.mmsNote}</Muted> : null}
      {open.entries.map((e) => (
        <View key={e.id} style={{ gap: 4 }}>
          <T>{labelOf(e, w)} · {kb(e.picture!.size)}</T>
          <Button kind="secondary" icon="chatbox-outline" title={w.textThis} onPress={send((key) => onText(key, e.id))} />
        </View>
      ))}
      {email && open.entries.length ? <Button kind="secondary" icon="mail-outline" title={w.emailAll(email)} onPress={send(onEmail)} /> : null}
    </View>
  )
}
