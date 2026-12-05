import { router, useLocalSearchParams } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { regionName } from '@web/i18n/regions'
import { plain } from '@web/lib/display'
import { getRegions, getService } from '../../src/api'
import { useLang } from '../../src/lang'
import { c } from '../../src/theme'
import { Button, Card, H, Muted, Notice, Screen, T, s } from '../../src/ui'
import { useLoad } from '../../src/useLoad'

export default function Service() {
  const { t, lang } = useLang()
  const { id } = useLocalSearchParams<{ id: string }>()
  const svc = useLoad(() => getService(id), id)
  const x = svc.data
  const regions = useLoad(getRegions, 'regions')
  const place = (slug: string) => regionName(lang, slug, regions.data?.find((r) => r.slug === slug)?.name ?? slug)

  if (!x) {
    return (
      <Screen back title={t.services.heading}>
        {svc.failed ? (
          <Card>
            <T accessibilityRole="alert">{t.services.error}</T>
            <Button kind="secondary" title={t.services.retry} onPress={svc.retry} />
          </Card>
        ) : <ActivityIndicator color={c.primary} />}
      </Screen>
    )
  }
  const fact = (label: string, value: string) => (
    <View key={label}><Muted>{label}</Muted><T style={s.strong}>{value}</T></View>
  )
  return (
    <Screen back title={plain(x.name)} intro={plain(x.organisation)}>
      <Muted style={{ color: c.primaryDark, fontWeight: '600' }}>{t.categories[x.category]}</Muted>
      <Card style={{ borderColor: c.primary, borderWidth: 2 }}>
        <H>{t.services.reachHeading}</H>
        <T selectable>{x.how_to_reach}</T>
        <Muted>{t.services.reachNote}</Muted>
      </Card>
      <Card>
        <H>{t.services.offersLabel}</H>
        <T>{x.offers}</T>
        <H style={{ marginTop: 8 }}>{t.services.servesLabel}</H>
        <T>{x.serves}</T>
      </Card>
      <Card>
        {fact(t.services.accessLabel, t.access[x.access_mode])}
        {fact(t.services.costLabel, x.cost)}
        {fact(t.services.hoursLabel, x.hours ?? t.services.hoursUnknown)}
        {fact(t.services.languagesLabel, x.languages.map((l) => t.languageNames[l]).join(', '))}
        {x.accessibility ? fact(t.services.accessibilityLabel, x.accessibility) : null}
        {x.safe_contact.length ? fact(t.services.safeContactLabel, x.safe_contact.map((k) => t.safeContact[k]).join(', ')) : null}
        {x.locality ? fact(t.services.areaLabel, x.locality) : null}
        {fact(t.services.regionsLabel, x.covers_all_regions ? t.services.nationwide : x.regions.map(place).join(', '))}
      </Card>
      <Card>
        <H>{t.services.requestHeading}</H>
        {x.accepts_requests ? (
          <>
            <T>{t.services.requestIntro}</T>
            <Button icon="send-outline" title={t.services.requestButton} onPress={() => router.push({ pathname: '/service/request/[id]', params: { id: x.id } })} />
          </>
        ) : <T>{t.services.requestNotForChildren}</T>}
      </Card>
      <Card>
        <H>{t.services.verifiedHeading}</H>
        {x.synthetic ? <Notice>{t.services.sample}</Notice> : null}
        <Muted>{t.services.checkedBy(plain(x.verification.verifier), x.verification.verified_at, x.verification.expires_at)}</Muted>
        <Muted>{t.services.sourceLabel}: {plain(x.verification.source)}</Muted>
      </Card>
    </Screen>
  )
}
