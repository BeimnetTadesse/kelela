import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import type { Referral } from '@web/api/referrals'
import type { Category } from '@web/api/services'
import { plain } from '@web/lib/display'
import { getService } from '../src/api'
import { useChat } from '../src/chat/Chat'
import { useLang } from '../src/lang'
import { listReferrals, withdrawReferral } from '../src/requests'
import { requestText } from '../src/strings'
import { c } from '../src/theme'
import { Button, Card, H, Muted, Notice, Screen, T, s } from '../src/ui'
import { useLoad } from '../src/useLoad'

const ALTERNATIVE_STATES = ['no_response', 'declined']

function Alternatives({ r }: { r: Referral }) {
  const { bundle } = useLang()
  const m = bundle.myRequests
  const { openChat } = useChat()
  // The service may have been hidden since; then simply no direct line is shown.
  const svc = useLoad(() => getService(r.service_id), r.service_id)
  return (
    <View style={{ gap: 8 }}>
      <H>{m.alternativesHeading}</H>
      {r.status === 'declined' ? <Muted>{m.noForwarding}</Muted> : null}
      {svc.data ? <T selectable>{m.alternativeDirect} {svc.data.how_to_reach}</T> : null}
      <Button kind="secondary" title={m.alternativeServices} onPress={() => router.dismissTo({ pathname: '/services', params: { category: r.need as Category } })} />
      <Button kind="secondary" title={m.alternativeGuide} onPress={openChat} />
      <Button kind="danger" title={m.alternativeEmergency} onPress={() => router.push('/help')} />
    </View>
  )
}

function RequestCard({ r, onChanged }: { r: Referral; onChanged: () => void }) {
  const { bundle } = useLang()
  const m = bundle.myRequests
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [history, setHistory] = useState(false)
  const when = (iso: string) => new Date(iso).toLocaleString()

  async function withdraw() {
    setBusy(true)
    setFailed(false)
    try {
      await withdrawReferral(r.id)
      setConfirming(false)
      onChanged()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card style={{ borderLeftWidth: 4, borderLeftColor: c.primary }}>
      <H>{plain(r.service_name)}</H>
      <Muted>{plain(r.organisation)}</Muted>
      <T>{m.statusLabel}: <T style={s.strong}>{m.statusNames[r.status] ?? r.status}</T></T>
      <T>{r.status_text}</T>
      <Muted>{m.sentLabel}: {when(r.created_at)}</Muted>
      <Muted>{m.sharedLabel}: {r.shared_fields.map((f) => m.fieldNames[f] ?? f).join(', ')}</Muted>
      {r.events.length > 0 ? <Button kind="secondary" icon={history ? 'chevron-up' : 'chevron-down'} title={m.history} onPress={() => setHistory((v) => !v)} /> : null}
      {history ? r.events.map((e, i) => (
        <Muted key={i}>• {m.statusNames[e.to_state] ?? e.to_state}{e.outcome_code ? ` (${m.codeNames[e.outcome_code] ?? e.outcome_code})` : ''}, {when(e.at)}</Muted>
      )) : null}
      {r.outcome_code && r.status !== 'cancelled' ? <Muted>{m.codeNames[r.outcome_code] ?? r.outcome_code}</Muted> : null}
      {ALTERNATIVE_STATES.includes(r.status) ? <Alternatives r={r} /> : null}
      {r.can_withdraw && !confirming ? <Button kind="secondary" title={m.withdraw} onPress={() => setConfirming(true)} /> : null}
      {r.can_withdraw && confirming ? (
        <View style={{ gap: 8 }}>
          <Notice>{r.opened ? m.confirmOpened : m.confirmUnopened}</Notice>
          {failed ? <T accessibilityRole="alert">{m.withdrawFailed}</T> : null}
          <Button kind="danger" title={busy ? m.withdrawing : m.confirmWithdraw} disabled={busy} onPress={withdraw} />
          <Button kind="secondary" title={m.keep} disabled={busy} onPress={() => setConfirming(false)} />
        </View>
      ) : null}
    </Card>
  )
}

export default function MyRequests() {
  const { t, lang, bundle } = useLang()
  const m = bundle.myRequests
  const [list, setList] = useState<Referral[]>()
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    setFailed(false)
    listReferrals().then(setList, () => setFailed(true))
  }, [])
  // Looked up again each time she comes back: there are no notifications.
  useFocusEffect(load)

  return (
    <Screen back title={m.heading} intro={requestText(lang)?.intro ?? m.intro}>
      <Notice>{m.simulated}</Notice>
      <Muted>{m.noNotifications} {m.notGuaranteed}</Muted>
      {failed ? (
        <Card>
          <T accessibilityRole="alert">{m.loadError}</T>
          <Button kind="secondary" title={t.services.retry} onPress={load} />
        </Card>
      ) : !list ? <ActivityIndicator color={c.primary} /> : list.length === 0 ? <T>{m.empty}</T> : null}
      {list?.map((r) => <RequestCard key={r.id} r={r} onChanged={load} />)}
      {list?.length ? <Button kind="secondary" icon="refresh" title={requestText(lang)?.refresh ?? t.services.retry} onPress={load} /> : null}
    </Screen>
  )
}
