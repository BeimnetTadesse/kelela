import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { RefusalError, type Consent } from '@web/api/referrals'
import { A11Y } from '@web/content/a11y'
import { regionName } from '@web/i18n/regions'
import { buildPayload, EMPTY, EXTRA_BY_CATEGORY, isValid, type Draft } from '@web/lib/referralDraft'
import { plain } from '@web/lib/display'
import { getRegions, getService } from '../../../src/api'
import { useLang } from '../../../src/lang'
import { createConsent, createReferral, newRequestKey } from '../../../src/requests'
import { requestText } from '../../../src/strings'
import { c, themed } from '../../../src/theme'
import { Button, Card, Chip, H, Icon, Muted, Notice, Screen, T, s } from '../../../src/ui'
import { useLoad } from '../../../src/useLoad'

/** One choice in a list: a round mark for "pick one", a box for "share this too". */
function Choice({ role, label, checked, onPress }: { role: 'radio' | 'checkbox'; label: string; checked: boolean; onPress: () => void }) {
  const mark = role === 'radio' ? (checked ? 'radio-button-on' : 'radio-button-off') : checked ? 'checkbox' : 'square-outline'
  return (
    <Pressable accessibilityRole={role} accessibilityState={{ checked }} accessibilityLabel={label} onPress={onPress} style={[st.choice, checked && st.choiceOn]}>
      <Icon name={mark} size={24} color={checked ? c.primary : c.muted} />
      <T style={s.grow}>{label}</T>
    </Pressable>
  )
}

export default function RequestContact() {
  const { t, lang, bundle } = useLang()
  const r = bundle.referral
  const own = requestText(lang)
  const { id } = useLocalSearchParams<{ id: string }>()
  const svc = useLoad(() => getService(id), id)
  const regions = useLoad(getRegions, 'regions')
  // The draft exists only in this screen's memory: nothing is stored or sent until she agrees.
  const [step, setStep] = useState<'edit' | 'confirm' | 'done'>('edit')
  const [d, setD] = useState<Draft>(EMPTY)
  const [agreed, setAgreed] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const key = useRef(newRequestKey()) // same key on retry, so a double tap or flaky network cannot send twice
  const consent = useRef<Consent | null>(null)
  const set = (p: Partial<Draft>) => setD((now) => ({ ...now, ...p }))

  const heading = step === 'confirm' ? r.confirmHeading : step === 'done' ? r.doneHeading : r.heading
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    AccessibilityInfo.announceForAccessibility(heading)
  }, [heading])

  const x = svc.data
  if (!x || !x.accepts_requests) {
    return (
      <Screen back title={r.heading}>
        {x ? <T>{r.noRequests}</T> : svc.failed ? (
          <Card>
            <T accessibilityRole="alert">{t.services.error}</T>
            <Button kind="secondary" title={t.services.retry} onPress={svc.retry} />
          </Card>
        ) : <ActivityIndicator color={c.primary} />}
      </Screen>
    )
  }

  const payload = buildPayload(d, x.category)
  const place = (slug: string) => regionName(lang, slug, regions.data?.find((g) => g.slug === slug)?.name ?? slug)
  const extraKey = EXTRA_BY_CATEGORY[x.category]
  const needsDetail = d.method === 'phone_call' || d.method === 'sms'
  const valid = isValid(d)
  const who = `${plain(x.organisation)}: ${plain(x.name)}`

  const label = (k: string, v: string) => {
    if (k === 'contact_method') return r.methods[v] ?? v
    if (k === 'contact_window') return r.windows[v] ?? v
    if (k === 'region') return place(v)
    if (k === 'language') return (t.languageNames as Record<string, string>)[v] ?? v
    if (r.extra[k]) return r.extra[k].options[v] ?? v
    return v
  }

  async function submit() {
    if (sending || !agreed || !x) return
    setSending(true)
    setError('')
    try {
      // Consent is recorded by the server first; the request is created only if it validates.
      consent.current ??= await createConsent(x.id, Object.keys(payload))
      await createReferral(consent.current, payload, key.current)
      setStep('done')
    } catch (e) {
      const message = e instanceof RefusalError && e.code === 'duplicate_active' ? r.duplicate : r.failedGeneric
      setError(message)
      AccessibilityInfo.announceForAccessibility(message)
    } finally {
      setSending(false)
    }
  }

  const simulated = <Notice>{r.simulated}</Notice>

  if (step === 'done') {
    return (
      <Screen key="done" back title={r.doneHeading}>
        {simulated}
        <Card style={{ borderColor: c.primary, borderWidth: 2 }}>
          <Icon name="checkmark-circle" size={40} />
          <H>{r.doneStatus}</H>
          <T>{r.doneLimits}</T>
          <T style={s.strong}>{who}</T>
        </Card>
        <Card>
          <T>{r.doneDirect}</T>
          <T selectable style={s.strong}>{x.how_to_reach}</T>
        </Card>
        <Button icon="list-outline" title={r.doneMy} onPress={() => router.replace('/requests')} />
      </Screen>
    )
  }

  if (step === 'confirm') {
    const fact = (name: string, value: string) => (
      <View><Muted>{name}</Muted><T style={s.strong}>{value}</T></View>
    )
    return (
      <Screen key="confirm" back title={r.confirmHeading}>
        {simulated}
        <Card style={{ borderTopWidth: 4, borderTopColor: c.primary }}>
          {fact(r.recipient, who)}
          {fact(r.purpose, r.purposeText)}
          {fact(r.need, t.categories[x.category])}
          <H style={st.sub}>{r.willShare}</H>
          {Object.keys(payload).map((k) => <T key={k}>• {r.fieldNames[k] ?? k}: {label(k, payload[k])}</T>)}
          <H style={st.sub}>{r.notShared}</H>
          {r.notSharedList.map((line, i) => <T key={i}>• {own && i === r.notSharedList.length - 1 ? own.notSharedLast : line}</T>)}
        </Card>
        <Card>{r.limits.map((line, i) => <Muted key={i}>• {line}</Muted>)}</Card>
        <Choice role="checkbox" label={r.agree} checked={agreed} onPress={() => setAgreed((v) => !v)} />
        {error ? <Notice>{error}</Notice> : null}
        <Button icon="send" title={sending ? r.sending : r.send} disabled={!agreed || sending} onPress={submit} />
        <Button kind="secondary" title={r.back} disabled={sending}
          onPress={() => { setAgreed(false); setError(''); consent.current = null; key.current = newRequestKey(); setStep('edit') }} />
        <Button kind="secondary" title={r.cancel} disabled={sending} onPress={() => router.back()} />
      </Screen>
    )
  }

  return (
    <Screen key="edit" back title={r.heading} intro={who}>
      {simulated}
      <T>{r.intro}</T>
      <Muted>{r.directNote} {x.how_to_reach}</Muted>

      <Card>
        <H style={st.sub}>{r.methodLabel}</H>
        <View accessibilityRole="radiogroup" style={st.list}>
          {x.safe_contact.map((m) => (
            <Choice key={m} role="radio" label={r.methods[m] ?? m} checked={d.method === m}
              onPress={() => set({ method: m, detail: m === 'in_person' ? '' : d.detail })} />
          ))}
        </View>
        {needsDetail ? (
          <View style={st.list}>
            <T style={s.strong}>{r.detailLabel}</T>
            <Muted>{r.detailHelp}</Muted>
            <TextInput accessibilityLabel={r.detailLabel} style={s.input} keyboardType="phone-pad" autoComplete="off" importantForAutofill="no"
              maxLength={20} value={d.detail} onChangeText={(detail) => set({ detail })} />
          </View>
        ) : null}
      </Card>

      <Card>
        <H style={st.sub}>{r.windowLabel}</H>
        <View style={s.chips}>
          {Object.entries(r.windows).map(([k, v]) => <Chip key={k} title={v} selected={d.window === k} onPress={() => set({ window: k })} />)}
        </View>
      </Card>

      {extraKey ? (
        <Card>
          <H style={st.sub}>{r.extra[extraKey].label}</H>
          <View style={s.chips}>
            {Object.entries(r.extra[extraKey].options).map(([k, v]) => (
              <Chip key={k} title={v} selected={d.extra === k} onPress={() => set({ extra: d.extra === k ? '' : k })} />
            ))}
          </View>
        </Card>
      ) : null}

      <Card>
        <H style={st.sub}>{r.optionalHeading}</H>
        <Choice role="checkbox" label={r.shareLanguage} checked={d.shareLanguage}
          onPress={() => set({ shareLanguage: !d.shareLanguage, language: x.languages.find((l) => l === lang) ?? x.languages[0] ?? 'en' })} />
        {d.shareLanguage ? (
          <View style={s.chips}>
            {x.languages.map((l) => <Chip key={l} title={t.languageNames[l]} selected={d.language === l} onPress={() => set({ language: l })} />)}
          </View>
        ) : null}
        <Choice role="checkbox" label={r.shareRegion} checked={d.shareRegion} onPress={() => set({ shareRegion: !d.shareRegion })} />
        {d.shareRegion ? (
          <View style={s.chips}>
            {(regions.data ?? []).map((g) => <Chip key={g.slug} title={place(g.slug)} selected={d.region === g.slug} onPress={() => set({ region: g.slug })} />)}
          </View>
        ) : null}
        <Choice role="checkbox" label={r.shareAlias} checked={d.shareAlias} onPress={() => set({ shareAlias: !d.shareAlias })} />
        {d.shareAlias ? (
          <TextInput accessibilityLabel={r.aliasLabel} placeholder={r.aliasLabel} placeholderTextColor={c.muted} style={s.input}
            maxLength={40} autoComplete="off" autoCorrect={false} importantForAutofill="no" value={d.alias} onChangeText={(alias) => set({ alias })} />
        ) : null}
      </Card>

      {!valid ? <Muted>{A11Y[lang].required}</Muted> : null}
      <Button title={r.review} disabled={!valid} onPress={() => setStep('confirm')} />
      <Button kind="secondary" title={r.cancel} onPress={() => router.back()} />
    </Screen>
  )
}

const st = themed(() => StyleSheet.create({
  sub: { fontSize: 17, lineHeight: 25 },
  list: { gap: 8 },
  choice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingHorizontal: 12, paddingVertical: 10 },
  choiceOn: { borderColor: c.primary, backgroundColor: c.tint },
}))
