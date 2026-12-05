import { router, useSegments } from 'expo-router'
import * as Speech from 'expo-speech'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { sendFeedback, type AskResponse, type ChatLanguage } from '@web/api/guide'
import { ApiError } from '@web/api/services'
import { ABOUT } from '@web/content/about'
import { chatAm, chatEn } from '@web/content/chat'
import { CHAT_WIDGET } from '@web/content/chatWidget'
import { isEmergencyText } from '@web/guide/emergency'
import { pickVoice } from '@web/lib/voice'
import { ask, rate } from '../api'
import { useLang } from '../lang'
import { onQuickExit } from '../quickExit'
import { guideIntro } from '../strings'
import { c, look, themed } from '../theme'
import { Button, Card, H, Icon, Muted, Notice, SafetyBar, T, s, type IconName } from '../ui'
import Mic, { type MicState } from './Mic'
import RichText from './RichText'

// The floating guide: a button on every screen that opens a full-screen chat.
// The conversation is kept in memory only: never written to the phone.
type Rating = 'helpful' | 'not_helpful' | 'wrong_language' | 'wrong_answer'
type Turn = { id: number; q: string; r?: AskResponse; error?: number; rated?: Rating; asking?: boolean }

const ChatContext = createContext<{ openChat: () => void; clearChat: () => void }>({ openChat: () => {}, clearChat: () => {} })
export const useChat = () => useContext(ChatContext)

const plainText = (text: string) => text.replace(/\*\*|^\s*[-•*]\s+/gm, '')

function Avatar() {
  return <View style={st.avatar} importantForAccessibility="no-hide-descendants"><Icon name="sparkles" size={14} color={c.onPrimary} /></View>
}
/** A reply from the guide: small avatar, then the bubble, as assistant apps lay it out. */
function Said({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Avatar />
      <View style={[s.grow, { gap: 8 }]}>{children}</View>
    </View>
  )
}
function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st.action, pressed && s.pressed]}>
      <Icon name={icon} size={20} color={c.muted} />
    </Pressable>
  )
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { lang, bundle, prefs, still } = useLang()
  const g = bundle.guide
  const ct = lang === 'am' ? chatAm : chatEn
  const w = CHAT_WIDGET[lang]
  const intro = guideIntro(lang)

  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [chosen, setChosen] = useState<ChatLanguage | null>(null)
  const [about, setAbout] = useState(false)
  const [mic, setMic] = useState<MicState>('idle')
  const [speaking, setSpeaking] = useState<number | null>(null)
  const [voiceless, setVoiceless] = useState<number | null>(null)
  const nextId = useRef(0)
  const scroll = useRef<ScrollViewInstance>(null)
  const shown = useRef('') // the exchange (and whether answered) already scrolled to

  const answerLang: ChatLanguage = chosen ?? (lang === 'am' ? 'am' : 'auto')
  useEffect(() => setChosen(null), [lang]) // changing the app language moves the answer language with it
  // Recognised on this phone while typing, before anything is sent.
  const emergency = isEmergencyText(question)
  const waiting = turns.some((x) => !x.r && x.error === undefined)

  const quiet = () => { Speech.stop(); setSpeaking(null) }
  const close = () => { quiet(); setMic('idle'); setOpen(false) }
  const clear = () => { quiet(); setTurns([]); setQuestion(''); setMic('idle'); shown.current = '' }
  useEffect(() => onQuickExit(() => { clear(); setChosen(null); setOpen(false) }), [])

  const send = (text = question) => {
    const q = text.trim()
    if (!q || isEmergencyText(q) || waiting) return // an emergency message is never sent
    const id = ++nextId.current
    setTurns((all) => [...all, { id, q }])
    setQuestion(''); setMic('idle'); Keyboard.dismiss()
    ask(q, answerLang).then(
      (r) => {
        setTurns((all) => all.map((x) => (x.id === id ? { ...x, r } : x)))
        if (prefs.autoRead && r.outcome === 'answered') listen({ id, q, r })
      },
      (e) => setTurns((all) => all.map((x) => (x.id === id ? { ...x, error: e instanceof ApiError ? e.status : 0 } : x))),
    )
  }
  const patch = (id: number, p: Partial<Turn>) => setTurns((all) => all.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const give = (turn: Turn, kind: Rating) => {
    rate(kind, turn.r?.language === 'am' ? 'am' : 'en', (turn.r?.sources ?? []).map((x) => x.chunk_id)).catch(() => undefined)
    patch(turn.id, { rated: kind, asking: false })
  }
  const listen = async (turn: Turn) => {
    if (speaking === turn.id) return quiet()
    quiet(); setVoiceless(null)
    const code = turn.r?.language === 'am' ? 'am' : 'en'
    // Android's speech engine often lists no voices the first time it is asked, while it is still starting.
    const list = () => Speech.getAvailableVoicesAsync().catch(() => [])
    let voices = await list()
    if (!voices.length) {
      await new Promise((r) => setTimeout(r, 1500))
      voices = await list()
    }
    const voice = pickVoice(voices.map((v) => ({ name: `${v.name} ${v.identifier}`, lang: v.language, id: v.identifier })), code)
    if (!voice) return setVoiceless(turn.id)
    const done = () => setSpeaking((now) => (now === turn.id ? null : now))
    setSpeaking(turn.id)
    Speech.speak(plainText(turn.r!.message), { voice: voice.id, language: voice.lang, rate: prefs.speechRate, onDone: done, onStopped: done, onError: done })
  }

  const go = (path: '/help' | '/services') => { close(); router.push(path) }
  const emergencyCard = (
    <Card style={{ borderColor: c.red, borderWidth: 2, backgroundColor: c.redSoft }}>
      <H accessibilityRole="alert">{g.emergencyHeading}</H>
      <T>{g.emergencyBody}</T>
      <Button kind="danger" title={g.emergencyButton} onPress={() => go('/help')} />
    </Card>
  )

  const reply = (x: Turn) => {
    if (x.error !== undefined) return <Said><View style={st.bubble}><T accessibilityRole="alert">{x.error === 429 ? g.rateLimited : g.askError}</T></View></Said>
    if (!x.r) return <Said><View style={st.bubble}><Muted accessibilityLiveRegion="polite">● ● ●  {g.asking}</Muted></View></Said>
    const r = x.r
    return (
      <Said>
        {r.outcome === 'emergency' ? emergencyCard : (
          <View style={st.bubble} accessibilityLiveRegion="polite"><RichText text={r.message} /></View>
        )}
        {(r.notices ?? []).map((n) => <Notice key={n}>{n}</Notice>)}
        {r.outcome === 'cards' ? (r.cards ?? []).map((card) => (
          <Card key={card.slug}>
            <H>{card.title}</H>
            {card.body.map((p, i) => <T key={i}>{p}</T>)}
            <Muted>{g.generalNote}</Muted>
            {card.synthetic ? <Muted>{g.syntheticTag}</Muted> : null}
          </Card>
        )) : null}
        {r.outcome === 'fallback' || r.outcome === 'refused' || r.outcome === 'off_topic' || r.outcome === 'unavailable' ? (
          <Card>
            <H>{g.humanHeading}</H>
            <T>{g.humanBody}</T>
            <Button title={g.humanButton} onPress={() => go('/services')} />
          </Card>
        ) : null}
        {r.outcome === 'answered' || r.outcome === 'cards' ? (
          <View style={st.actions}>
            {r.outcome === 'answered' ? <Action icon={speaking === x.id ? 'stop-circle-outline' : 'volume-high-outline'} label={speaking === x.id ? ct.stopListening : ct.listen} onPress={() => listen(x)} /> : null}
            {x.rated ? <Muted style={s.grow}>{ct.thanks}</Muted> : (
              <>
                <Action icon="thumbs-up-outline" label={ct.helpful} onPress={() => give(x, 'helpful')} />
                <Action icon="thumbs-down-outline" label={ct.notHelpful} onPress={() => patch(x.id, { asking: !x.asking })} />
              </>
            )}
          </View>
        ) : null}
        {x.asking && !x.rated ? (
          <View style={s.chips}>
            {([['not_helpful', ct.notHelpful], ['wrong_answer', ct.wrongAnswer], ['wrong_language', ct.wrongLanguage]] as const).map(([kind, label]) => (
              <Pressable key={kind} accessibilityRole="button" onPress={() => give(x, kind)} style={s.chip}><T style={s.chipText}>{label}</T></Pressable>
            ))}
          </View>
        ) : null}
        {voiceless === x.id ? <Muted accessibilityLiveRegion="polite">{ct.noVoice}</Muted> : null}
      </Said>
    )
  }

  const micNote = { idle: '', recording: ct.micStop, working: ct.micWorking, review: ct.micReview, failed: ct.micFailed, unavailable: ct.micUnavailable }[mic]
  const canSend = !!question.trim() && !emergency && !waiting

  return (
    <ChatContext.Provider value={{ openChat: () => setOpen(true), clearChat: clear }}>
      <View style={s.grow}>
        {children}
        {open ? null : <Launcher label={w.open} onPress={() => setOpen(true)} />}
      </View>
      <Modal visible={open} animationType={still ? 'none' : 'slide'} onRequestClose={close}>
        <SafeAreaProvider>
          <SafeAreaView style={s.screen}>
            <View style={st.header}>
              <Avatar />
              <View style={s.grow}>
                <H style={st.title}>{g.heading}</H>
              </View>
              {turns.length ? <Action icon="trash-outline" label={g.clear} onPress={clear} /> : null}
              <Action icon="close" label={w.close} onPress={close} />
            </View>
            {/* The chat covers the screen, so it carries the two safety controls itself. */}
            <SafetyBar onLeaveScreen={close} />
            <KeyboardAvoidingView style={s.grow} behavior="padding">
              <ScrollView ref={scroll} style={s.grow} contentContainerStyle={{ padding: 14, gap: 14 }} keyboardShouldPersistTaps="handled">
                <Notice>{g.notice}</Notice>
                <Said><View style={st.bubble}><T>{intro.hello}</T></View></Said>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: about }} onPress={() => setAbout(!about)} style={st.about}>
                  <T style={[s.strong, s.grow]}>{ABOUT[lang].howItWorks}</T>
                  <Icon name={about ? 'chevron-up' : 'chevron-down'} size={18} />
                </Pressable>
                {about ? (
                  <Card>
                    <T><T style={s.strong}>{ct.scopeHeading}: </T>{ct.scopeBody}</T>
                    <T>{intro.privacy}</T>
                  </Card>
                ) : null}
                {turns.map((x) => (
                  // Show the start of the newest exchange once when asked and once when answered, so a long answer is read
                  // from the top. Later size changes (such as rating it) must not move the page.
                  <View key={x.id} style={{ gap: 10 }} onLayout={(e) => {
                    const now = `${x.id}:${x.r || x.error !== undefined ? 'answered' : 'asked'}`
                    if (x.id !== turns[turns.length - 1].id || shown.current === now) return
                    shown.current = now
                    scroll.current?.scrollTo({ y: e.nativeEvent.layout.y - 8 })
                  }}>
                    <View style={st.mine}><T selectable style={{ color: c.onPrimary }}>{x.q}</T></View>
                    {reply(x)}
                  </View>
                ))}
                {emergency ? emergencyCard : null}
              </ScrollView>

              <View style={st.composer}>
                {turns.length === 0 && !question ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityLabel={ct.suggestedHeading} keyboardShouldPersistTaps="handled">
                    {ct.suggested.map((q) => (
                      <Pressable key={q} accessibilityRole="button" onPress={() => setQuestion(q)} style={st.suggestion}><T style={st.small}>{q}</T></Pressable>
                    ))}
                  </ScrollView>
                ) : null}
                {micNote ? <Muted accessibilityLiveRegion="polite">{micNote}</Muted> : null}
                <View style={st.pill}>
                  <TextInput style={st.input} accessibilityLabel={g.askLabel} placeholder={g.askLabel} placeholderTextColor={c.muted}
                    value={question} onChangeText={setQuestion} multiline maxLength={500} autoComplete="off" importantForAutofill="no" />
                  <Mic t={ct} language={answerLang} onText={setQuestion} onState={setMic} />
                  <Pressable accessibilityRole="button" accessibilityLabel={g.askButton} accessibilityState={{ disabled: !canSend }} disabled={!canSend} onPress={() => send()} style={[st.send, !canSend && s.pressed]}>
                    <Icon name="arrow-up" color={c.onPrimary} />
                  </Pressable>
                </View>
                <View style={st.languages} accessibilityLabel={ct.langLabel}>
                  {([['auto', ct.auto], ['en', ct.english], ['am', ct.amharic]] as const).map(([code, label]) => (
                    <Pressable key={code} accessibilityRole="button" accessibilityState={{ selected: answerLang === code }} onPress={() => setChosen(code)} style={[st.language, answerLang === code && st.languageOn]}>
                      <T style={st.small}>{label}</T>
                    </Pressable>
                  ))}
                </View>
                <Muted style={st.help}>{g.askHelp}</Muted>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </ChatContext.Provider>
  )
}

/** The round button that floats above the tab bar. Hidden while typing so it never covers a field. */
function Launcher({ label, onPress }: { label: string; onPress: () => void }) {
  useLang() // redraw when the theme changes
  const insets = useSafeAreaInsets()
  const onTabs = useSegments()[0] === '(tabs)'
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const hidden = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => { shown.remove(); hidden.remove() }
  }, [])
  if (typing) return null
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [st.launcher, { bottom: insets.bottom + (onTabs ? 64 : 16) }, pressed && s.pressed]}>
      <Icon name="chatbubble-ellipses" size={26} color={c.onPrimary} />
    </Pressable>
  )
}

const st = themed(() => StyleSheet.create({
  launcher: { position: 'absolute', right: 16, width: 60, height: 60, borderRadius: 30, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', elevation: 8, borderWidth: 2, borderColor: c.card },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: c.card },
  title: { fontSize: 17, lineHeight: 24 },
  avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  action: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: -4 },
  bubble: { alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: c.card, borderRadius: 18, borderTopLeftRadius: 4, padding: 12, borderWidth: 1, borderColor: c.line },
  mine: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: c.primary, borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  about: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  composer: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, gap: 6, backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.line },
  suggestion: { width: 220, minHeight: 56, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.tintSoft },
  pill: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderRadius: 26, borderWidth: 1, borderColor: c.field, paddingLeft: 14, paddingRight: 4, paddingVertical: 2 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, fontSize: 16 * look.scale, color: c.text, paddingVertical: 10 },
  send: { width: 44, height: 44, marginBottom: 2, borderRadius: 22, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  languages: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  language: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: c.line },
  languageOn: { backgroundColor: c.tint, borderColor: c.primary },
  small: { fontSize: 13, lineHeight: 18 },
  help: { fontSize: 12, lineHeight: 17 },
}))
