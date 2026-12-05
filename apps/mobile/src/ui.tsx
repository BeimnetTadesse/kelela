import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import type { ComponentProps, ReactNode } from 'react'
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLang } from './lang'
import { lockNow, quickExit } from './quickExit'
import { lockText } from './strings'
import { c, look, serif, themed } from './theme'

export type IconName = ComponentProps<typeof Ionicons>['name']
export const Icon = ({ name, size = 22, color = c.primary }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no" />
)

export function T({ style, ...p }: TextProps) {
  const { rtl } = useLang()
  const flat = (StyleSheet.flatten([s.text, rtl && s.rtl, style]) ?? {}) as TextStyle
  // The chosen text size and bold text apply to every piece of text.
  return <Text {...p} style={[flat, { fontSize: (flat.fontSize ?? 16) * look.scale, lineHeight: flat.lineHeight ? flat.lineHeight * look.scale : undefined }, look.bold && { fontWeight: '700' }]} />
}
export const H = ({ style, ...p }: TextProps) => <T accessibilityRole="header" {...p} style={[s.h, style]} />
export const Muted = ({ style, ...p }: TextProps) => <T {...p} style={[s.muted, style]} />

export function Card({ children, onPress, style, label }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.card, style, pressed && s.pressed]}>
      {children}
    </Pressable>
  )
}

export function Button({ title, onPress, kind = 'primary', icon, disabled }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger'; icon?: IconName; disabled?: boolean }) {
  const light = kind === 'secondary'
  const color = light ? c.primary : kind === 'danger' ? '#fff' : c.onPrimary
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, light ? s.btnLight : { backgroundColor: kind === 'danger' ? c.red : c.primary }, (pressed || disabled) && s.pressed]}>
      {icon ? <Icon name={icon} size={18} color={color} /> : null}
      <T style={[s.btnText, { color }]}>{title}</T>
    </Pressable>
  )
}

export function Chip({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[s.chip, selected && s.chipOn]}>
      <T style={[s.chipText, selected && { color: c.onPrimary, fontWeight: '600' }]}>{title}</T>
    </Pressable>
  )
}

export function Row({ icon, title, text, onPress }: { icon: IconName; title: string; text?: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={s.row}>
      <View style={s.tile}><Icon name={icon} /></View>
      <View style={s.grow}>
        <T style={s.strong}>{title}</T>
        {text ? <Muted>{text}</Muted> : null}
      </View>
      <Icon name="chevron-forward" size={18} color={c.muted} />
    </Card>
  )
}

export const Notice = ({ children }: { children: ReactNode }) => <View style={s.notice}><T style={s.noticeText}>{children}</T></View>

/** On every screen, in the same place: Get help now and Leave quickly. */
export function SafetyBar({ onLeaveScreen }: { onLeaveScreen?: () => void } = {}) {
  const { t, lang } = useLang()
  return (
    <View style={s.safety}>
      <Pressable accessibilityRole="button" onPress={() => { onLeaveScreen?.(); router.push('/help') }} style={[s.safetyBtn, { backgroundColor: c.red, borderColor: c.red }]}>
        <Icon name="add" size={18} color="#fff" />
        <T style={[s.safetyText, { color: '#fff' }]}>{t.getHelp}</T>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={lockText(lang).hide} onPress={lockNow} style={s.lockBtn}>
        <Icon name="eye-off-outline" size={20} color={c.text} />
      </Pressable>
      <Pressable accessibilityRole="button" onPress={quickExit} style={s.safetyBtn}>
        <Icon name="exit-outline" size={18} color={c.text} />
        <T style={s.safetyText}>{t.quickExit}</T>
      </Pressable>
    </View>
  )
}

export function Screen({ title, intro, back, children, scroll = true, footer }: { title: string; intro?: string; back?: boolean; children: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  const { rtl } = useLang()
  const head = (
    <View style={s.head}>
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.back}>
          <Icon name={rtl ? 'arrow-forward' : 'arrow-back'} />
        </Pressable>
      ) : null}
      <View style={s.grow}>
        <H style={s.title}>{title}</H>
        {intro ? <Muted>{intro}</Muted> : null}
      </View>
    </View>
  )
  return (
    <SafeAreaView style={s.screen} edges={back ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}>
      <SafetyBar />
      <KeyboardAvoidingView style={s.grow} behavior="padding">
        {scroll ? (
          <ScrollView contentContainerStyle={[s.body, s.clearOfButton]} keyboardShouldPersistTaps="handled">{head}{children}</ScrollView>
        ) : (
          <View style={[s.body, s.grow]}>{head}{children}</View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export const s = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  grow: { flex: 1 },
  body: { padding: 16, gap: 12 },
  clearOfButton: { paddingBottom: 96 },
  head: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 4 },
  back: { width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, lineHeight: 34 },
  text: { fontSize: 16, lineHeight: 24, color: c.text },
  rtl: { writingDirection: 'rtl', textAlign: 'right' },
  h: { fontFamily: serif, fontWeight: '700', color: c.heading, fontSize: 19, lineHeight: 28 },
  strong: { fontWeight: '600', color: c.heading },
  muted: { color: c.muted, fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 16, gap: 8, elevation: 2 },
  pressed: { opacity: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 44, height: 44, borderRadius: 12, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' },
  btn: { minHeight: 48, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  btnLight: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  btnText: { fontWeight: '600', textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingVertical: 6, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingHorizontal: 14, justifyContent: 'center' },
  chipOn: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontSize: 14 },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: c.field, backgroundColor: c.card, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 * look.scale, color: c.text },
  notice: { backgroundColor: c.amberSoft, borderColor: c.amberLine, borderWidth: 1, borderRadius: 12, padding: 12 },
  noticeText: { color: c.amberText, fontSize: 13, lineHeight: 20 },
  safety: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: c.card, borderBottomWidth: 1, borderBottomColor: c.line },
  safetyBtn: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: c.line, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  lockBtn: { width: 48, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  safetyText: { fontSize: 14, lineHeight: 18, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
}))
