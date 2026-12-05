import * as Location from 'expo-location'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Linking, Platform, TextInput, View } from 'react-native'
import { compose, emailProblem, left, LONGEST_MINUTES, minutesProblem, phoneProblem, smsUrl, stage, type Plan } from '../src/checkin/core'
import { endPlan, loadPlan, startPlan } from '../src/checkin/device'
import { ChooseFiles, SendFiles, type Chosen } from '../src/checkin/FilesPicker'
import { canEmail, canText, emailFiles, textFile } from '../src/checkin/evidence'
import { useLang } from '../src/lang'
import { checkinText } from '../src/strings'
import { c } from '../src/theme'
import { Button, Card, Chip, H, Muted, Notice, Screen, T, s } from '../src/ui'

const PRESETS = [5, 15, 30, 60]

export default function CheckIn() {
  const { lang } = useLang()
  const w = checkinText(lang)
  const [plan, setPlan] = useState<Plan | null>()
  const [now, setNow] = useState(Date.now())
  const [minutes, setMinutes] = useState(5)
  const [custom, setCustom] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState(w.defaultMessage)
  const [location, setLocation] = useState(false)
  const [reminder, setReminder] = useState(w.reminderChoices[0])
  const [email, setEmail] = useState('')
  const [files, setFiles] = useState<Chosen[]>([])
  const [review, setReview] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useFocusEffect(useCallback(() => { loadPlan().then(setPlan); setNow(Date.now()) }, []))
  useEffect(() => {
    if (!plan) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [plan])

  const length = custom ? Number(custom) : minutes
  const ready = !minutesProblem(length) && !phoneProblem(phone) && !!message.trim() && (!files.length || !email.trim() || !emailProblem(email))
  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true); setNote('')
    try { await fn() } catch { setNote(w.failed) } finally { setBusy(false) }
  }

  const start = () => run(async () => {
    // Asked now, while she is here, so that it does not get in the way later.
    if (location) await Location.requestForegroundPermissionsAsync()
    const next: Plan = { until: Date.now() + length * 60_000, name: name.trim(), phone: phone.trim(), message: message.trim(), location, reminder: reminder.trim(),
      ...(files.length ? { email: email.trim() || undefined, items: files.map((f) => f.id) } : {}) }
    setPlan(await startPlan(next)); setNow(Date.now()); setReview(false)
  })
  const safe = () => run(async () => {
    await endPlan()
    setPlan(null); setName(''); setPhone(''); setMessage(w.defaultMessage); setLocation(false); setReminder(w.reminderChoices[0]); setEmail(''); setFiles([]); setNote(w.ended)
  })
  const more = () => run(async () => {
    if (!plan) return
    const next = { ...plan, until: Math.max(plan.until, Date.now()) + 15 * 60_000 }
    setPlan(await startPlan(next)); setNow(Date.now())
  })
  /** The words she wrote, plus where she is right now if she asked for that. */
  async function words(p: Plan): Promise<string> {
    let at: { latitude: number; longitude: number } | undefined
    if (p.location) {
      try {
        if (!(await Location.requestForegroundPermissionsAsync()).granted) throw new Error('refused')
        const here = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
          new Promise<never>((_, fail) => setTimeout(() => fail(new Error('slow')), 15000)),
        ])
        at = here.coords
      } catch {
        setNote(w.noPlace)
      }
    }
    return compose(p.message, w.placeLabel, at)
  }
  const opened = (line: string) => setNote((was) => [was, line].filter(Boolean).join(' '))
  /** Opens the phone's own messaging app with the words filled in. Only she can press send there. */
  const send = () => run(async () => {
    if (!plan) return
    await Linking.openURL(smsUrl(plan.phone, await words(plan), Platform.OS === 'ios'))
    opened(w.opened)
  })
  /** The same words with one chosen file, as a picture message to the number. */
  const textOne = async (key: string, id: string) => {
    if (!plan) return
    setNote('')
    if (!(await canText())) return setNote(w.noSms)
    if (!(await textFile(key, id, plan.phone, await words(plan)))) return setNote(w.filesGone)
    opened(w.opened)
  }
  /** Or all of them in one email. */
  const emailAll = async (key: string) => {
    if (!plan?.items || !plan.email) return
    setNote('')
    if (!(await canEmail())) return setNote(w.noMail)
    if (!(await emailFiles(key, plan.items, plan.email, w.subject, await words(plan)))) return setNote(w.filesGone)
    opened(w.openedMail)
  }

  const input = (label: string, value: string, set: (v: string) => void, more?: object) => (
    <View style={{ gap: 4 }}>
      <T style={s.strong}>{label}</T>
      <TextInput style={s.input} accessibilityLabel={label} value={value} onChangeText={(v) => { set(v); setReview(false) }}
        autoComplete="off" autoCorrect={false} importantForAutofill="no" {...more} />
    </View>
  )
  const status = note ? <Notice><T accessibilityLiveRegion="assertive">{note}</T></Notice> : null

  if (plan === undefined) return <Screen back title={w.title}>{null}</Screen>

  if (plan) {
    const at = stage(plan, now)
    return (
      <Screen back title={w.title}>
        <Card style={{ borderColor: at === 'running' ? c.primary : c.red, borderWidth: 2 }}>
          <H style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">{at === 'due' ? w.due : at === 'soon' ? w.soon : w.running}</H>
          {at !== 'due' ? <T style={{ textAlign: 'center', fontSize: 40, lineHeight: 52 }}>{left(plan.until - now)}</T> : null}
          <Muted style={{ textAlign: 'center' }}>{w.to(plan.name, plan.phone)}</Muted>
        </Card>
        {plan.reminded === false ? <Notice>{w.noReminders}</Notice> : null}
        {status}
        <Button icon="checkmark-circle-outline" title={w.safe} onPress={safe} disabled={busy} />
        <Button kind="secondary" icon="time-outline" title={w.more} onPress={more} disabled={busy} />
        <Button kind={at === 'due' ? 'danger' : 'secondary'} icon="chatbox-outline" title={w.send} onPress={send} disabled={busy} />
        {plan.items?.length ? (
          <Card>
            <H>{w.filesFor(plan.items.length)}</H>
            <SendFiles w={w} ids={plan.items} email={plan.email} onText={textOne} onEmail={emailAll} />
          </Card>
        ) : null}
        <Card>
          <Muted>{w.messageLabel}</Muted>
          <T>{plan.message}</T>
          {plan.location ? <Muted>{w.willAddPlace}</Muted> : null}
        </Card>
        <Muted>{w.stays}</Muted>
      </Screen>
    )
  }

  return (
    <Screen back title={w.title} intro={w.intro}>
      <Notice>{w.limit}</Notice>
      {status}
      <Card>
        <H>{w.howLong}</H>
        <View style={s.chips}>
          {PRESETS.map((m) => <Chip key={m} title={w.minutes(m)} selected={!custom && minutes === m} onPress={() => { setMinutes(m); setCustom(''); setReview(false) }} />)}
        </View>
        {input(w.custom(LONGEST_MINUTES), custom, (v) => setCustom(v.replace(/\D/g, '')), { keyboardType: 'number-pad', maxLength: 4 })}
      </Card>
      <Card>
        <H>{w.who}</H>
        {input(w.name, name, setName, { maxLength: 40 })}
        {input(w.phone, phone, setPhone, { keyboardType: 'phone-pad', maxLength: 20 })}
        {input(w.messageLabel, message, setMessage, { multiline: true, maxLength: 300 })}
        <Chip title={`${location ? '☑' : '☐'} ${w.addPlace}`} selected={location} onPress={() => { setLocation((v) => !v); setReview(false) }} />
      </Card>
      {/* Placeholder only. Sending without her needs a server and SMS and email providers, none of which exist yet,
          so it cannot be switched on and nothing about it is saved. */}
      <Card>
        <H>{w.autoHeading}</H>
        <Button kind="secondary" icon="lock-closed-outline" title={w.autoButton} disabled onPress={() => undefined} />
        <Muted>{w.autoNote}</Muted>
      </Card>
      <Card>
        <H>{w.filesHeading}</H>
        <Muted>{w.filesIntro}</Muted>
        <ChooseFiles w={w} chosen={files} onChosen={(f) => { setFiles(f); setReview(false) }} />
        {files.length ? input(w.email, email, setEmail, { keyboardType: 'email-address', autoCapitalize: 'none', maxLength: 100 }) : null}
      </Card>
      <Card>
        <H>{w.reminderHeading}</H>
        <Muted>{w.reminderHelp}</Muted>
        <View style={s.chips}>
          {w.reminderChoices.map((line) => <Chip key={line} title={line} selected={reminder === line} onPress={() => { setReminder(line); setReview(false) }} />)}
        </View>
        {input(w.reminderOwn, reminder, setReminder, { maxLength: 60 })}
      </Card>
      {!review ? <Button title={w.check} disabled={!ready} onPress={() => setReview(true)} /> : (
        <Card style={{ backgroundColor: c.amberSoft, borderColor: c.amberLine }}>
          <H>{w.preview}</H>
          <T>{w.minutes(length)} · {w.to(name.trim(), phone.trim())}</T>
          <T style={s.strong}>{message.trim()}</T>
          {location ? <T>{w.willAddPlace}</T> : null}
          {files.length ? <T style={s.strong}>{w.filesFor(files.length)}</T> : <T>{w.noEvidence}</T>}
          {files.length ? <T>{w.filesHow(phone.trim(), email.trim())}</T> : null}
          {files.map((f) => <T key={f.id}>• {f.label}</T>)}
          {files.length ? <T>• {w.filesRule}</T> : null}
          <T>• {w.reminderSays(reminder.trim() || w.reminderChoices[0])}</T>
          {w.rules.map((line) => <T key={line}>• {line}</T>)}
          <Button title={w.start} onPress={start} disabled={busy || !ready} />
          <Button kind="secondary" title={w.notNow} onPress={() => setReview(false)} />
        </Card>
      )}
    </Screen>
  )
}
