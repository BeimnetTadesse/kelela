import { useEffect, useRef, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { appLock } from './device'

// What is shown when the app is hidden: a small catch-the-star game. It has no words about help, safety or KELELA,
// in any language. Holding the picture opens the way back (with the PIN, if one was set).
const CELLS = Array.from({ length: 9 }, (_, i) => i)

export function LockScreen({ onOpen }: { onOpen: () => void }) {
  const [score, setScore] = useState(0)
  const [star, setStar] = useState(4)
  const [asking, setAsking] = useState(false)
  const [pin, setPin] = useState('')
  const [wait, setWait] = useState('')
  const checking = useRef(false)
  const held = useRef(false)

  useEffect(() => {
    const timer = setInterval(() => setStar((s) => (s + 1 + Math.floor(Math.random() * 8)) % 9), 1100)
    return () => clearInterval(timer)
  }, [])

  const comeBack = async () => {
    if (await appLock.hasPin().catch(() => true)) setAsking(true)
    else onOpen()
  }
  const enter = async (value: string) => {
    const digits = value.replace(/\D/g, '')
    setPin(digits)
    if (digits.length !== 6 || checking.current) return
    checking.current = true
    try {
      const r = await appLock.check(digits)
      if (r.ok) return onOpen()
      setPin('')
      setWait(r.waitSeconds ? `${r.waitSeconds}s` : '✕')
    } finally {
      checking.current = false
    }
  }

  return (
    <SafeAreaView style={st.screen}>
      {/* Opens when the finger lifts: taking this screen away under a finger makes the next one ignore a touch. */}
      <Pressable accessibilityRole="imagebutton" accessibilityLabel="Lumi" delayLongPress={900}
        onPressIn={() => { held.current = false }} onLongPress={() => { held.current = true }}
        onPressOut={() => { if (held.current) { held.current = false; comeBack() } }}>
        <Image source={require('../../assets/icon.png')} style={st.face} />
      </Pressable>
      <Text style={st.title}>Lumi</Text>
      <Text style={st.score} accessibilityLabel={`Score ${score}`}>★ {score}</Text>
      {asking ? (
        <View style={st.pad}>
          <TextInput accessibilityLabel="Code" autoFocus secureTextEntry keyboardType="number-pad" maxLength={6} value={pin} onChangeText={enter}
            autoComplete="off" importantForAutofill="no" style={st.input} />
          <Text style={st.wait} accessibilityLiveRegion="polite">{wait}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => { setAsking(false); setPin(''); setWait('') }} style={st.close}>
            <Text style={st.closeText}>✕</Text>
          </Pressable>
        </View>
      ) : (
        <View style={st.board}>
          {CELLS.map((i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={i === star ? 'Star' : 'Empty'} style={st.cell}
              onPress={() => { if (i === star) { setScore((n) => n + 1); setStar((i + 4) % 9) } }}>
              <Text style={st.star}>{i === star ? '⭐' : ''}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  )
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#7EC8F0', alignItems: 'center', justifyContent: 'center', gap: 12 },
  face: { width: 112, height: 112, borderRadius: 56, borderWidth: 4, borderColor: '#fff' },
  title: { fontSize: 36, fontWeight: '800', color: '#12384f' },
  score: { fontSize: 22, fontWeight: '700', color: '#12384f' },
  board: { width: 312, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { width: 96, height: 96, borderRadius: 20, backgroundColor: '#ffffffcc', alignItems: 'center', justifyContent: 'center' },
  star: { fontSize: 44 },
  pad: { alignItems: 'center', gap: 10, height: 312 },
  input: { width: 220, height: 56, borderRadius: 16, backgroundColor: '#fff', color: '#12384f', textAlign: 'center', fontSize: 24, letterSpacing: 8 },
  wait: { fontSize: 20, color: '#12384f' },
  close: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 24, color: '#12384f' },
})
