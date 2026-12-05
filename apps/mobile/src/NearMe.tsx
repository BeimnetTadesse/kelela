import * as Location from 'expo-location'
import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { canDirect, byDistance, directionsUrl, formatKm, placed, type Point } from '@web/emergency/geo'
import { isDisplayable, todayISO, type EmergencyData, type Facility } from '@web/emergency/logic'
import { enFeatures } from '@web/emergency/features'
import { enUi } from '@web/emergency/ui'
import am from '@web/emergency/locales/am'
import ar from '@web/emergency/locales/ar'
import om from '@web/emergency/locales/om'
import ti from '@web/emergency/locales/ti'
import { useLang } from './lang'
import { c, themed } from './theme'
import { Button, Card, H, Icon, Muted, Notice, T, s, type IconName } from './ui'

// "Find near me": the position is asked for only after a tap, used on this phone to sort the built-in list,
// kept in memory only, and never sent anywhere.
type Filter = 'all' | 'medical' | 'police' | 'counselling' | 'legal_aid' | 'shelter'
type Status = 'idle' | 'locating' | 'on' | 'denied' | 'failed'
const PAGE = 15

const kindOf = (f: Facility): Filter => (f.kind === 'osc' || f.kind === 'health_facility' ? 'medical' : f.kind === 'police_unit' ? 'police' : f.kind)
const ICON: Record<Filter, IconName> = { all: 'apps-outline', medical: 'medkit-outline', police: 'shield-outline', counselling: 'chatbubbles-outline', legal_aid: 'scale-outline', shelter: 'home-outline' }

const TEXT = {
  en: {
    find: 'Find near me', stop: 'Stop using my location', private: 'Your location stays on this phone. It is not sent or saved.',
    denied: 'Location was not shared, so nothing was used. You can allow it in the phone settings, or browse services instead.',
    failed: 'Your location could not be found. Check that location is on, then try again.',
    none: 'No place of this kind has a map position in this app yet. You can look in Find services.',
    far: 'The closest listed place is far from you. This list does not cover every area.', more: 'Show more',
    maps: 'Directions open a maps app, which may keep a history of the search.',
  },
  am: {
    find: 'በአቅራቢያዬ ፈልግ', stop: 'መገኛዬን መጠቀም አቁም', private: 'መገኛዎ በዚህ ስልክ ላይ ብቻ ይቆያል። አይላክም፤ አይቀመጥም።',
    denied: 'መገኛ አልተጋራም፤ ስለዚህ ምንም ጥቅም ላይ አልዋለም። በስልኩ ቅንብር መፍቀድ ወይም አገልግሎቶችን ማሰስ ይችላሉ።',
    failed: 'መገኛዎ አልተገኘም። መገኛ መብራቱን አረጋግጠው እንደገና ይሞክሩ።',
    none: 'የዚህ ዓይነት ቦታ በዚህ መተግበሪያ ውስጥ የካርታ አቀማመጥ እስካሁን የለውም። በአገልግሎቶች ፈልግ ውስጥ ማየት ይችላሉ።',
    far: 'የተዘረዘረው ቅርብ ቦታ ከእርስዎ ሩቅ ነው። ዝርዝሩ ሁሉንም አካባቢ አይሸፍንም።', more: 'ተጨማሪ አሳይ',
    maps: 'አቅጣጫ የካርታ መተግበሪያ ይከፍታል፤ ፍለጋውን በታሪክ ሊያስቀምጥ ይችላል።',
  },
}

export default function NearMe({ data, heading }: { data: EmergencyData; heading: string }) {
  const { lang, t } = useLang()
  const locale = lang === 'en' ? null : { am, om, ti, ar }[lang]
  const feat = locale ? { ...enFeatures, ...locale.features } : enFeatures
  const kinds = (locale?.ui ?? enUi).kind
  const w = lang === 'am' ? TEXT.am : TEXT.en // other languages: not translated yet
  const [status, setStatus] = useState<Status>('idle')
  const [here, setHere] = useState<Point | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [count, setCount] = useState(PAGE)

  const locate = async () => {
    setStatus('locating')
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (!permission.granted) return setStatus('denied')
      const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 20000)),
      ])
      setHere({ lat: position.coords.latitude, lon: position.coords.longitude })
      setStatus('on')
    } catch {
      setStatus('failed')
    }
  }
  const stop = () => { setHere(null); setStatus('idle'); setFilter('all'); setCount(PAGE) }

  const label: Record<Filter, string> = { all: feat.all, medical: feat.medical, police: feat.police, counselling: kinds.counselling, legal_aid: kinds.legal_aid, shelter: kinds.shelter }
  const today = todayISO()
  const near = here ? byDistance(placed(data.facilities.filter((f) => isDisplayable(f, today))), here) : []
  const list = near.filter((f) => filter === 'all' || kindOf(f) === filter)

  return (
    <View style={{ gap: 12 }}>
      <H>{heading}</H>
      {here ? null : (
        <Card style={st.start}>
          <View style={st.pin}><Icon name="location" size={30} color={c.onPrimary} /></View>
          <Button title={status === 'locating' ? feat.locating : w.find} icon="navigate" onPress={locate} disabled={status === 'locating'} />
          {status === 'locating' ? <ActivityIndicator color={c.primary} /> : null}
          <Muted style={st.centre}>{w.private}</Muted>
        </Card>
      )}
      {status === 'denied' || status === 'failed' ? (
        <View accessibilityRole="alert"><Notice>{status === 'denied' ? w.denied : w.failed}</Notice></View>
      ) : null}
      {status === 'denied' ? <Button kind="secondary" title={t.nav.findServices} onPress={() => router.push('/services')} /> : null}

      {here ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
            {(['all', 'medical', 'police', 'counselling', 'legal_aid', 'shelter'] as const).map((k) => (
              <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: filter === k }} onPress={() => { setFilter(k); setCount(PAGE) }} style={[st.bubble, filter === k && st.bubbleOn]}>
                <Icon name={ICON[k]} size={18} color={filter === k ? c.onPrimary : c.primary} />
                <T style={[st.bubbleText, filter === k && { color: c.onPrimary }]}>{label[k]}</T>
              </Pressable>
            ))}
          </ScrollView>
          <Muted accessibilityLiveRegion="polite">{feat.listNear} · {list.length}</Muted>
          {list.length === 0 ? (
            <Card>
              <T>{w.none}</T>
              <Button kind="secondary" title={t.nav.findServices} onPress={() => router.push('/services')} />
            </Card>
          ) : null}
          {list.length && list[0].km > 50 ? <Notice>{w.far}</Notice> : null}
          {list.slice(0, count).map((f) => (
            <Card key={f.id}>
              <View style={s.row}>
                <View style={s.tile}><Icon name={ICON[kindOf(f)]} /></View>
                <View style={s.grow}>
                  <T style={s.strong}>{f.name}</T>
                  <Muted>{kinds[f.kind]}</Muted>
                </View>
                <View style={st.distance}><T style={st.distanceText}>{formatKm(f.km)}</T></View>
              </View>
              <Muted>{f.source.startsWith('OpenStreetMap') ? feat.listed : f.details}</Muted>
              {canDirect(f) ? <Button kind="secondary" icon="navigate-outline" title={feat.directions} onPress={() => Linking.openURL(directionsUrl(f))} /> : null}
            </Card>
          ))}
          {list.length > count ? <Button kind="secondary" title={w.more} onPress={() => setCount(count + PAGE)} /> : null}
          <Muted>{w.maps}</Muted>
          <Muted>© OpenStreetMap contributors (ODbL)</Muted>
          <Button kind="secondary" title={w.stop} onPress={stop} />
        </>
      ) : null}
    </View>
  )
}

const st = themed(() => StyleSheet.create({
  start: { alignItems: 'stretch', paddingVertical: 20, gap: 12 },
  pin: { alignSelf: 'center', width: 60, height: 60, borderRadius: 30, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  centre: { textAlign: 'center' },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, elevation: 1 },
  bubbleOn: { backgroundColor: c.primary, borderColor: c.primary },
  bubbleText: { fontSize: 14, fontWeight: '600' },
  distance: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: c.tint },
  distanceText: { fontSize: 13, fontWeight: '700', color: c.primaryDark },
}))
