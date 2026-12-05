import { File, Paths } from 'expo-file-system'
import * as ImagePicker from 'expo-image-picker'
import { useFocusEffect } from 'expo-router'
import * as ScreenCapture from 'expo-screen-capture'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AppState, Image, Modal, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLang } from '../../src/lang'
import { onQuickExit } from '../../src/quickExit'
import { captureText, exportText, MOBILE, timelineText, vaultText } from '../../src/strings'
import { c } from '../../src/theme'
import { Button, Card, Chip, H, Muted, Notice, SafetyBar, Screen, T, s } from '../../src/ui'
import { toBase64 } from '../../src/vault/base64'
import { MAX_PICTURE_BYTES, pinProblem, type Entry, type Fields, type Integrity } from '../../src/vault/core'
import { vault } from '../../src/vault/device'
import { exportEntries } from '../../src/vault/exportDevice'
import { incidentsOf, timeline } from '../../src/vault/timeline'
import { discardRecording, finishRecording, play, startRecording, stopPlaying, sweepTemporary, watchRecording, type Recording } from '../../src/vault/recorder'

// Local date and time, so the day shown matches the person's own clock.
const stamp = (d: Date) => {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`
}
const blank = (): Fields => ({ when: stamp(new Date()), where: '', who: '', what: '' })

export default function Record() {
  const { lang } = useLang()
  const v = vaultText(lang)
  const w = captureText(lang)
  const tl = timelineText(lang)
  const x = exportText(lang)
  // Exporting: nothing is chosen until she chooses it.
  const [choosing, setChoosing] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const [reviewing, setReviewing] = useState(false)
  const [withDetails, setWithDetails] = useState(true)
  const locks = useRef(0) // counts locks, so that an export started before one writes nothing after it
  const [newest, setNewest] = useState(true)
  const [incident, setIncident] = useState('')
  const [editing, setEditing] = useState('') // id of the entry whose details are being changed
  const [ready, setReady] = useState<boolean | null>(null)
  const [key, setKey] = useState<string | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [understood, setUnderstood] = useState(false)
  const [pin, setPin] = useState('')
  const [again, setAgain] = useState('')
  const [message, setMessage] = useState('')
  const [draft, setDraft] = useState<Fields | null>(null)
  const [shown, setShown] = useState('')
  const [busy, setBusy] = useState(false)
  const [checked, setChecked] = useState<Record<string, Integrity>>({})
  const picking = useRef(false)
  // Asked once each time the record is unlocked, before the first photo or recording.
  const [safe, setSafe] = useState(false)
  const [asking, setAsking] = useState<'photo' | 'audio' | null>(null)
  const [recording, setRecording] = useState<Recording>(null)
  const [seconds, setSeconds] = useState(0)
  const [listening, setListening] = useState('')
  const keyRef = useRef<string | null>(null)
  keyRef.current = key

  const lock = useCallback(() => {
    setKey(null); setEntries([]); setChecked({}); setDraft(null); setShown(''); setPin(''); setAgain(''); setMessage('')
    setSafe(false); setAsking(null); setListening(''); setIncident(''); setEditing('')
    setChoosing(false); setPicked([]); setReviewing(false); setWithDetails(true); locks.current += 1
    stopPlaying(); finishRecording() // a recording in progress is stopped and saved, never lost silently
  }, [])

  useEffect(() => watchRecording((now, saved) => {
    setRecording(now)
    if (now || saved === undefined) return
    setMessage(saved ? w.recorded : w.notSaved)
    const k = keyRef.current
    if (k) vault.list(k).then(setEntries, () => undefined)
  }), [w.recorded, w.notSaved])
  useEffect(() => {
    if (!recording) return
    const tick = () => setSeconds(Math.floor((Date.now() - recording.startedAt) / 1000))
    tick()
    const timer = setInterval(tick, 500)
    return () => clearInterval(timer)
  }, [recording])

  // While this screen is open: no screenshots or screen recording, and no preview in recent apps.
  // Leaving the screen or the app locks the record again.
  useFocusEffect(useCallback(() => {
    ScreenCapture.preventScreenCaptureAsync('record').catch(() => undefined)
    sweepTemporary()
    vault.hasPin().then(setReady, () => setMessage(v.failed))
    return () => { lock(); ScreenCapture.allowScreenCaptureAsync('record').catch(() => undefined) }
  }, [lock, v.failed]))
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && !picking.current) lock()
    })
    return () => sub.remove()
  }, [lock])
  useEffect(() => onQuickExit(lock), [lock])

  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true); setMessage('')
    try { await fn() } catch (e) { setMessage(e instanceof Error && e.message === 'too big' ? v.tooBig : v.failed) } finally { setBusy(false) }
  }
  const open = async (k: string) => { setEntries(await vault.list(k)); setKey(k); setPin(''); setAgain('') }

  const create = () => run(async () => {
    const problem = pinProblem(pin)
    if (problem) return setMessage(problem === 'short' ? v.pinShort : v.pinWeak)
    if (pin !== again) return setMessage(v.pinMismatch)
    await open(await vault.setup(pin))
    setReady(true)
  })
  const unlock = () => run(async () => {
    const r = await vault.unlock(pin)
    if (r.ok) return open(r.key)
    setPin('')
    setMessage(r.waitSeconds ? v.wait(r.waitSeconds) : v.wrongPin)
  })

  const addPicture = () => run(async () => {
    if (!key) return
    picking.current = true
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: false })
      const asset = picked.canceled ? null : picked.assets[0]
      if (!asset) return
      const file = new File(asset.uri)
      try {
        if (file.size > MAX_PICTURE_BYTES) throw new Error('too big')
        await vault.add(key, blank(), { mime: asset.mimeType ?? 'image/jpeg', data: await file.bytes() })
      } finally {
        // Remove only the picker's temporary copy in this app's cache. Never touch the person's own file.
        if (asset.uri.startsWith(Paths.cache.uri) && file.exists) file.delete()
      }
      setEntries(await vault.list(key))
      setMessage(v.originalKept)
    } finally {
      picking.current = false
    }
  })

  const takePhoto = () => run(async () => {
    if (!key) return
    // The permission question and the camera app both come to the front; the record stays unlocked for them.
    picking.current = true
    try {
      if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) return setMessage(w.noCamera)
      const taken = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, exif: false })
      const asset = taken.canceled ? null : taken.assets[0]
      if (!asset) return
      const file = new File(asset.uri)
      try {
        if (file.size > MAX_PICTURE_BYTES) throw new Error('too big')
        await vault.add(key, blank(), { mime: asset.mimeType ?? 'image/jpeg', data: await file.bytes() })
      } finally {
        if (asset.uri.startsWith(Paths.cache.uri) && file.exists) file.delete()
      }
      setEntries(await vault.list(key))
      setMessage(w.photoSaved)
    } finally {
      picking.current = false
    }
  })

  const recordAudio = () => run(async () => {
    if (!key) return
    picking.current = true // the permission question can briefly send the app to the background
    try {
      if ((await startRecording(key, blank())) === 'refused') setMessage(w.noMic)
    } finally {
      picking.current = false
    }
  })
  const capture = (kind: 'photo' | 'audio') => {
    if (!safe) return setAsking(kind)
    return kind === 'photo' ? takePhoto() : recordAudio()
  }
  const agree = () => {
    const kind = asking
    setSafe(true); setAsking(null)
    if (kind === 'photo') takePhoto()
    else if (kind === 'audio') recordAudio()
  }

  const closeForm = () => { setDraft(null); setEditing('') }
  const saveNote = () => run(async () => {
    if (!key || !draft || (!editing && !draft.what.trim())) return
    const fields = { ...draft, incident: draft.incident?.trim() || undefined }
    if (editing) await vault.update(key, editing, fields)
    else await vault.add(key, fields)
    closeForm()
    setIncident('') // so that what was just saved is not hidden by the filter
    setEntries(await vault.list(key))
  })

  const endExport = () => { setChoosing(false); setReviewing(false); setPicked([]); setWithDetails(true) }
  const chosenEntries = () => timeline(entries, false).flatMap((d) => d.entries).filter((e) => picked.includes(e.id))
  const doExport = () => run(async () => {
    if (!key) return
    const list = chosenEntries()
    const words = {
      title: x.title, note: x.note, date: v.when, where: v.where, who: v.who, what: v.what, incident: tl.incidentLabel,
      added: tl.addedLabel, edited: tl.editedLabel, file: tl.fileLabel, fingerprint: v.fingerprint, check: v.integrity,
    }
    const started = locks.current
    picking.current = true // the phone's folder picker comes to the front
    try {
      const result = await exportEntries(key, list, words, withDetails, (iso) => stamp(new Date(iso)), () => locks.current === started)
      if (locks.current !== started) return
      setMessage(x[result])
      if (result !== 'cancelled') endExport()
    } finally {
      picking.current = false
    }
  })

  const confirm = (question: string, action: string, fn: () => Promise<void>) =>
    Alert.alert(action, question, [{ text: v.cancel, style: 'cancel' }, { text: action, style: 'destructive', onPress: () => run(fn) }])
  const erase = () => confirm(v.eraseAsk, v.erase, async () => { await vault.eraseAll(); lock(); setReady(false); setUnderstood(false) })

  const pinInput = (label: string, value: string, set: (x: string) => void) => (
    <View style={{ gap: 4 }}>
      <T style={s.strong}>{label}</T>
      <TextInput style={s.input} accessibilityLabel={label} value={value} onChangeText={(x) => set(x.replace(/\D/g, ''))}
        keyboardType="number-pad" secureTextEntry maxLength={6} autoComplete="off" importantForAutofill="no" />
    </View>
  )
  const title = MOBILE[lang].vaultTitle
  const status = message ? <Notice><T accessibilityLiveRegion="assertive">{message}</T></Notice> : null

  if (ready === null) return <Screen title={title}>{status}</Screen>

  if (!ready) {
    return (
      <Screen title={title} intro={v.intro}>
        <Card style={{ backgroundColor: c.amberSoft, borderColor: c.amberLine }}>
          <H>{v.warnHeading}</H>
          {v.warnings.map((w) => <T key={w}>• {w}</T>)}
        </Card>
        {!understood ? <Button title={v.understand} onPress={() => setUnderstood(true)} /> : (
          <Card>
            {pinInput(v.newPin, pin, setPin)}
            {pinInput(v.repeatPin, again, setAgain)}
            <Muted>{v.pinNote}</Muted>
            {status}
            <Button title={v.createPin} onPress={create} disabled={busy} />
          </Card>
        )}
      </Screen>
    )
  }

  if (!key) {
    return (
      <Screen title={title} intro={v.intro}>
        <Card>
          {pinInput(v.enterPin, pin, setPin)}
          {status}
          <Button title={v.unlock} icon="lock-open-outline" onPress={unlock} disabled={busy || pin.length !== 6} />
        </Card>
        <Muted>{v.forgot}</Muted>
        <Button kind="secondary" title={v.erase} onPress={erase} />
      </Screen>
    )
  }

  const field = (k: keyof Fields, label: string, help?: string) => (
    <View key={k} style={{ gap: 4 }}>
      <T style={s.strong}>{label}</T>
      {help ? <Muted>{help}</Muted> : null}
      <TextInput style={s.input} accessibilityLabel={label} value={draft![k] ?? ''} onChangeText={(x) => setDraft({ ...draft!, [k]: x })}
        multiline={k === 'what'} maxLength={k === 'what' ? 2000 : k === 'incident' ? 40 : 200} autoComplete="off" autoCorrect={false} importantForAutofill="no" />
    </View>
  )
  const names = incidentsOf(entries)
  const form = () => (
    <Card>
      {field('when', v.when, tl.dateHelp)}
      {field('where', v.where)}
      {field('who', v.who)}
      {field('what', v.what)}
      {field('incident', tl.incident, tl.incidentHelp)}
      {names.length ? (
        <View style={s.chips}>
          {names.map((n) => <Chip key={n} title={n} selected={draft!.incident === n} onPress={() => setDraft({ ...draft!, incident: draft!.incident === n ? '' : n })} />)}
        </View>
      ) : null}
      <Button title={v.save} onPress={saveNote} disabled={busy || (!editing && !draft!.what.trim())} />
      <Button kind="secondary" title={v.cancel} onPress={closeForm} />
    </Card>
  )

  const card = (e: Entry) => {
    if (editing === e.id && draft) return <View key={e.id}>{form()}</View>
    const kind = !e.picture ? 'note' : e.picture.mime.startsWith('audio/') ? 'audio' : 'picture'
    return (
      <Card key={e.id}>
        <Muted>{tl.kinds[kind]}{e.incident ? ` · ${e.incident}` : ''}</Muted>
        {choosing ? (
          <Chip title={`${picked.includes(e.id) ? '☑' : '☐'} ${x.include}`} selected={picked.includes(e.id)}
            onPress={() => { setReviewing(false); setPicked((all) => (all.includes(e.id) ? all.filter((i) => i !== e.id) : [...all, e.id])) }} />
        ) : null}
        <T style={s.strong}>{e.when}</T>
        {e.where ? <Muted>{v.where}: {e.where}</Muted> : null}
        {e.who ? <Muted>{v.who}: {e.who}</Muted> : null}
        {e.what ? <T>{e.what}</T> : null}
        <Muted>{v.addedAt(stamp(new Date(e.addedAt)))}</Muted>
        {e.editedAt ? <Muted>{tl.edited(stamp(new Date(e.editedAt)))}</Muted> : null}
        {kind === 'picture' ? (
          <Button kind="secondary" icon="eye-outline" title={v.view}
            onPress={() => run(async () => setShown(`data:${e.picture!.mime};base64,${toBase64(await vault.picture(key, e.id))}`))} />
        ) : null}
        {kind === 'audio' ? (
          <>
            <Button kind="secondary" icon={listening === e.id ? 'stop' : 'play-outline'} title={listening === e.id ? w.stopPlay : w.play}
              onPress={() => run(async () => {
                if (listening === e.id) { stopPlaying(); return setListening('') }
                await play(key, e.id)
                setListening(e.id)
              })} />
            <Muted>{w.playNote}</Muted>
          </>
        ) : null}
        {e.picture?.sha256 ? (
          <>
            <Muted>{v.fingerprint}</Muted>
            <T selectable style={{ fontSize: 12, lineHeight: 18 }}>{e.picture.sha256.match(/.{8}/g)!.join(' ')}</T>
            <Button kind="secondary" icon="shield-checkmark-outline" title={v.checkFile} disabled={busy}
              onPress={() => run(async () => { const r = await vault.verify(key, e.id); setChecked((all) => ({ ...all, [e.id]: r })) })} />
            {checked[e.id] ? <Notice><T accessibilityLiveRegion="polite">{v.integrity[checked[e.id]]}</T></Notice> : null}
          </>
        ) : null}
        <Button kind="secondary" icon="create-outline" title={tl.edit}
          onPress={() => { setEditing(e.id); setDraft({ when: e.when, where: e.where, who: e.who, what: e.what, incident: e.incident ?? '' }) }} />
        <Button kind="secondary" icon="trash-outline" title={v.remove}
          onPress={() => confirm(v.removeAsk, v.remove, async () => { stopPlaying(); closeForm(); await vault.remove(key, e.id); setEntries(await vault.list(key)) })} />
      </Card>
    )
  }
  // A filter whose last entry was removed or renamed no longer hides anything.
  const chosen = names.includes(incident) ? incident : ''

  return (
    <Screen title={title}>
      <Button kind="secondary" icon="lock-closed-outline" title={v.lock} onPress={lock} />
      <Button icon="image-outline" title={v.addScreenshot} onPress={addPicture} disabled={busy} />
      <Button kind="secondary" icon="camera-outline" title={w.photo} onPress={() => capture('photo')} disabled={busy} />
      <Button kind="secondary" icon="mic-outline" title={w.record} onPress={() => capture('audio')} disabled={busy} />
      <Button kind="secondary" icon="create-outline" title={v.addNote} onPress={() => { setEditing(''); setDraft(blank()) }} />
      {asking ? (
        <Card style={{ backgroundColor: c.amberSoft, borderColor: c.amberLine }}>
          <H>{w.safeHeading}</H>
          {w.safe.map((line) => <T key={line}>• {line}</T>)}
          <Button title={w.safeYes} onPress={agree} />
          <Button kind="secondary" title={w.notNow} onPress={() => setAsking(null)} />
        </Card>
      ) : null}
      {status}
      {draft && !editing ? form() : null}
      {entries.length && !choosing ? <Button kind="secondary" icon="download-outline" title={x.start} onPress={() => { closeForm(); setMessage(''); setChoosing(true) }} /> : null}
      {choosing && !reviewing ? (
        <Card style={{ borderColor: c.primary, borderWidth: 2 }}>
          <T style={s.strong} accessibilityLiveRegion="polite">{x.count(picked.length)}</T>
          <Button title={x.next} disabled={!picked.length} onPress={() => setReviewing(true)} />
          <Button kind="secondary" title={x.stop} onPress={endExport} />
        </Card>
      ) : null}
      {reviewing ? (
        <Card style={{ backgroundColor: c.amberSoft, borderColor: c.amberLine }}>
          <H>{x.heading}</H>
          <T>{x.willWrite}</T>
          {chosenEntries().map((e) => <T key={e.id}>• {e.when} ({tl.kinds[!e.picture ? 'note' : e.picture.mime.startsWith('audio/') ? 'audio' : 'picture']})</T>)}
          <T>• {x.files(chosenEntries().filter((e) => e.picture).length)}</T>
          <T>• {x.textFile}</T>
          <Chip title={`${withDetails ? '☑' : '☐'} ${x.details}`} selected={withDetails} onPress={() => setWithDetails((on) => !on)} />
          {x.warnings.map((line) => <T key={line}>⚠ {line}</T>)}
          <Button title={x.go} onPress={doExport} disabled={busy} />
          <Button kind="secondary" title={x.stop} onPress={endExport} />
        </Card>
      ) : null}
      {entries.length === 0 ? <Muted>{v.empty}</Muted> : (
        <>
          <H>{tl.heading}</H>
          <View style={s.chips}>
            <Chip title={tl.newest} selected={newest} onPress={() => setNewest(true)} />
            <Chip title={tl.oldest} selected={!newest} onPress={() => setNewest(false)} />
          </View>
          {names.length ? (
            <View style={s.chips}>
              <Chip title={tl.all} selected={!chosen} onPress={() => setIncident('')} />
              {names.map((n) => <Chip key={n} title={n} selected={chosen === n} onPress={() => setIncident(n)} />)}
            </View>
          ) : null}
        </>
      )}
      {entries.some((e) => e.picture?.sha256) ? <Muted>{v.fingerprintNote}</Muted> : null}
      {timeline(entries, newest, chosen).map((d) => (
        <View key={d.day ?? 'none'} style={{ gap: 12 }}>
          <H style={{ color: c.primaryDark }}>{d.day ?? tl.noDate}</H>
          {d.entries.map(card)}
        </View>
      ))}
      <Button kind="secondary" title={v.erase} onPress={erase} />

      {/* Covers the whole screen so that it is always clear when the microphone is on. */}
      <Modal visible={!!recording} onRequestClose={() => { finishRecording() }} animationType="none">
        <SafeAreaView style={s.screen}>
          <SafetyBar onLeaveScreen={() => { finishRecording() }} />
          <View style={[s.body, s.grow, { justifyContent: 'center' }]}>
            <H accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: c.red }}>● {w.recording}</H>
            <T style={{ textAlign: 'center', fontSize: 40, lineHeight: 52 }}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</T>
            <Muted style={{ textAlign: 'center' }}>{w.recordingNote}</Muted>
            <Button kind="danger" icon="stop" title={w.stop} onPress={() => { finishRecording() }} />
            <Button kind="secondary" icon="trash-outline" title={w.discard} onPress={() => { discardRecording() }} />
          </View>
        </SafeAreaView>
      </Modal>

      <Modal visible={!!shown} onRequestClose={() => setShown('')} animationType="fade">
        <SafeAreaView style={s.screen}>
          <SafetyBar />
          <View style={[s.body, s.grow]}>
            <Button title={v.close} onPress={() => setShown('')} />
            {shown ? <Image source={{ uri: shown }} resizeMode="contain" style={s.grow} accessibilityLabel={v.view} /> : null}
          </View>
        </SafeAreaView>
      </Modal>
    </Screen>
  )
}
