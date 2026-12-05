import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { Category, SearchFilters, ServiceCard } from '@web/api/services'
import { enUi } from '@web/emergency/ui'
import am from '@web/emergency/locales/am'
import ar from '@web/emergency/locales/ar'
import om from '@web/emergency/locales/om'
import ti from '@web/emergency/locales/ti'
import { regionName } from '@web/i18n/regions'
import { plain } from '@web/lib/display'
import { getRegions, searchServices } from '../../src/api'
import { useLang } from '../../src/lang'
import { c, look, themed } from '../../src/theme'
import { Button, Card, H, Icon, Muted, Screen, T, s, type IconName } from '../../src/ui'
import { useLoad } from '../../src/useLoad'

// Each kind of help has its own picture and colour. The words beside them carry the meaning.
const KINDS: Record<Category, { icon: IconName; hue: string }> = {
  osc: { icon: 'medkit-outline', hue: '#d6577a' },
  health_facility: { icon: 'fitness-outline', hue: '#d65745' },
  police_unit: { icon: 'shield-outline', hue: '#3b7ddd' },
  legal_aid: { icon: 'briefcase-outline', hue: '#8b6fd6' },
  counselling: { icon: 'chatbubbles-outline', hue: '#0f9d8f' },
  shelter: { icon: 'home-outline', hue: '#c98a12' },
  child_protection: { icon: 'happy-outline', hue: '#3f9b57' },
  disability_support: { icon: 'accessibility-outline', hue: '#2b95b8' },
  anti_trafficking: { icon: 'hand-left-outline', hue: '#b06a3b' },
  online_abuse: { icon: 'phone-portrait-outline', hue: '#6a72d8' },
}
const CATEGORIES = Object.keys(KINDS) as Category[]
const NONE: SearchFilters = { category: '', region: '', language: '', q: '' }

export default function Services() {
  const { t, lang, still } = useLang()
  const [filters, setFilters] = useState<SearchFilters>(NONE)
  const [word, setWord] = useState('')
  const [picking, setPicking] = useState(false)
  const regions = useLoad(getRegions, 'regions')
  const results = useLoad(() => searchServices(filters), JSON.stringify(filters))
  const set = (patch: Partial<SearchFilters>) => setFilters((f) => ({ ...f, ...patch }))
  // "Find other services" on My requests opens this screen on one kind of help.
  const { category } = useLocalSearchParams<{ category?: Category }>()
  useEffect(() => {
    if (!category) return
    setFilters({ ...NONE, category })
    setWord('')
    router.setParams({ category: undefined })
  }, [category])
  const place = (slug: string) => regionName(lang, slug, regions.data?.find((r) => r.slug === slug)?.name ?? slug)

  // Short names for the filter bubbles; kinds without one use the site's own description.
  const short = (lang === 'en' ? enUi : { am, om, ti, ar }[lang].ui).kind as Record<string, string>
  const kindName = (k: Category) => short[k] ?? t.categories[k].replace(/[.።]\s*$/, '')

  const bubble = (key: string, label: string, icon: IconName, selected: boolean, onPress: () => void) => (
    <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[st.bubble, selected && st.bubbleOn]}>
      <Icon name={icon} size={18} color={selected ? c.onPrimary : c.primary} />
      <T style={[st.bubbleText, selected && { color: c.onPrimary }]}>{label}</T>
    </Pressable>
  )
  const fact = (icon: IconName, text: string) => (
    <View key={icon} style={st.fact}>
      <Icon name={icon} size={14} color={c.muted} />
      <T style={st.factText} numberOfLines={2}>{text}</T>
    </View>
  )

  const card = (x: ServiceCard) => {
    const kind = KINDS[x.category] ?? KINDS.counselling
    return (
      <Card key={x.id} style={st.card} onPress={() => router.push({ pathname: '/service/[id]', params: { id: x.id } })}>
        <View style={st.top}>
          <View style={[st.tile, { backgroundColor: kind.hue + '22' }]}><Icon name={kind.icon} size={26} color={kind.hue} /></View>
          <View style={s.grow}>
            <T style={st.kind}>{kindName(x.category)}</T>
            <H style={st.name}>{plain(x.name)}</H>
            <Muted>{plain(x.organisation)}</Muted>
          </View>
          <Icon name="chevron-forward" size={18} color={c.muted} />
        </View>
        {x.synthetic ? (
          <View style={st.sample}>
            <Icon name="warning-outline" size={14} color={c.amberText} />
            <T style={st.sampleText}>{t.services.sample}</T>
          </View>
        ) : null}
        <T numberOfLines={3}>{plain(x.summary)}</T>
        <View style={st.facts}>
          {fact('location-outline', x.covers_all_regions ? t.services.allRegions : x.regions.map(place).join(', '))}
          {fact('enter-outline', t.access[x.access_mode])}
          {fact('cash-outline', x.cost)}
        </View>
        <View style={st.checked}>
          <Icon name="shield-checkmark-outline" size={16} />
          <Muted style={st.checkedText}>{t.services.checkedBy(plain(x.verification.verifier), x.verification.verified_at, x.verification.expires_at)}</Muted>
        </View>
      </Card>
    )
  }

  const filtered = !!(filters.category || filters.region || filters.q)
  const reset = () => { setWord(''); setFilters(NONE) }

  return (
    <Screen title={t.services.heading} intro={t.services.intro}>
      <View style={st.search}>
        <Icon name="search" size={20} color={c.muted} />
        <TextInput style={st.input} accessibilityLabel={t.services.searchLabel} accessibilityHint={t.services.searchHint}
          placeholder={t.services.searchLabel} placeholderTextColor={c.muted} value={word} onChangeText={setWord} maxLength={100}
          autoCorrect={false} autoComplete="off" onSubmitEditing={() => set({ q: word })} returnKeyType="search" />
        {word ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t.services.clear} onPress={() => { setWord(''); set({ q: '' }) }} style={st.round}>
            <Icon name="close-circle" size={20} color={c.muted} />
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={t.services.searchButton} onPress={() => set({ q: word })} style={[st.round, st.go]}>
          <Icon name="arrow-forward" size={20} color={c.onPrimary} />
        </Pressable>
      </View>
      <Muted style={st.hint}>{t.services.searchHint}</Muted>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.bubbles} accessibilityLabel={t.services.needLabel}>
        {bubble('all', t.services.allNeeds, 'apps-outline', !filters.category, () => set({ category: '' }))}
        {CATEGORIES.map((k) => bubble(k, kindName(k), KINDS[k].icon, filters.category === k, () => set({ category: filters.category === k ? '' : k })))}
      </ScrollView>

      <View style={st.bar}>
        <T style={[s.strong, s.grow]} accessibilityLiveRegion="polite">{results.data ? t.services.count(results.data.count) : ' '}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t.services.regionLabel}: ${filters.region ? place(filters.region) : t.services.allRegions}`} onPress={() => setPicking(true)} style={st.region}>
          <Icon name="location-outline" size={16} />
          <T style={st.regionText}>{filters.region ? place(filters.region) : t.services.allRegions}</T>
          <Icon name="chevron-down" size={14} />
        </Pressable>
      </View>

      <View style={st.note}>
        <Icon name="information-circle-outline" size={18} color={c.amberText} />
        <T style={st.noteText}>{t.services.honestNote}</T>
      </View>

      {results.failed ? (
        <Card>
          <T accessibilityRole="alert">{t.services.error}</T>
          <Button kind="secondary" title={t.services.retry} onPress={results.retry} />
        </Card>
      ) : !results.data ? (
        <ActivityIndicator size="large" color={c.primary} accessibilityLabel={t.services.loading} />
      ) : results.data.count === 0 ? (
        <Card style={st.empty}>
          <Icon name="search-outline" size={36} color={c.muted} />
          <T style={{ textAlign: 'center' }}>{t.services.empty}</T>
        </Card>
      ) : results.data.items.map(card)}
      {filtered ? <Button kind="secondary" icon="refresh-outline" title={t.services.clear} onPress={reset} /> : null}

      <Modal visible={picking} transparent animationType={still ? 'none' : 'slide'} onRequestClose={() => setPicking(false)}>
        <Pressable style={st.shade} onPress={() => setPicking(false)} accessible={false} />
        <SafeAreaView edges={['bottom']} style={st.sheet}>
          <View style={st.handle} />
          <H style={{ paddingHorizontal: 20 }}>{t.services.regionLabel}</H>
          <ScrollView>
            {[{ slug: '', name: '' }, ...(regions.data ?? [])].map((r) => {
              const on = filters.region === r.slug
              return (
                <Pressable key={r.slug || 'any'} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { set({ region: r.slug }); setPicking(false) }} style={st.option}>
                  <T style={[s.grow, on && s.strong]}>{r.slug ? place(r.slug) : t.services.allRegions}</T>
                  <Icon name={on ? 'radio-button-on' : 'radio-button-off'} color={on ? c.primary : c.muted} />
                </Pressable>
              )
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </Screen>
  )
}

const st = themed(() => StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 56, borderRadius: 28, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, paddingLeft: 16, paddingRight: 6, elevation: 3 },
  input: { flex: 1, minHeight: 48, fontSize: 16 * look.scale, color: c.text },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  go: { backgroundColor: c.primary },
  hint: { fontSize: 12, lineHeight: 17, marginTop: -6, paddingHorizontal: 16 },
  bubbles: { gap: 8, paddingVertical: 2 },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  bubbleOn: { backgroundColor: c.primary, borderColor: c.primary },
  bubbleText: { fontSize: 14, fontWeight: '600' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  region: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: c.tint },
  regionText: { fontSize: 13, fontWeight: '600', color: c.primaryDark },
  note: { flexDirection: 'row', gap: 8, backgroundColor: c.amberSoft, borderRadius: 12, padding: 10 },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18, color: c.amberText },
  card: { gap: 10, borderRadius: 20, elevation: 3 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  kind: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: c.primaryDark },
  name: { fontSize: 18, lineHeight: 25 },
  sample: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: c.amberSoft, borderWidth: 1, borderColor: c.amberLine, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  sampleText: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: c.amberText, flexShrink: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%', backgroundColor: c.tintSoft, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  factText: { fontSize: 12, lineHeight: 18, flexShrink: 1 },
  checked: { flexDirection: 'row', gap: 6, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 },
  checkedText: { flex: 1, fontSize: 12, lineHeight: 17 },
  empty: { alignItems: 'center', paddingVertical: 28 },
  shade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '70%', backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, gap: 8 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.line },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: c.line },
}))
