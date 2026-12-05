import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import { useLang } from '../lang'
import { lockText } from '../strings'
import { c } from '../theme'
import { Button, Muted, Notice, T, s } from '../ui'
import { pinProblem } from '../vault/core'
import { appLock } from './device'

/** Setting or removing the PIN that opens the app again after it was hidden. */
export function LockPin() {
  const { lang } = useLang()
  const w = lockText(lang)
  const [has, setHas] = useState<boolean>()
  const [pin, setPin] = useState('')
  const [again, setAgain] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { appLock.hasPin().then(setHas, () => setMessage(w.failed)) }, [w.failed])

  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true); setMessage('')
    try { await fn() } catch { setMessage(w.failed) } finally { setBusy(false) }
  }
  const save = () => run(async () => {
    const problem = pinProblem(pin)
    if (problem) return setMessage(problem === 'short' ? w.short : w.weak)
    if (pin !== again) return setMessage(w.mismatch)
    await appLock.setPin(pin)
    setHas(true); setPin(''); setAgain(''); setMessage(w.saved)
  })
  const remove = () => run(async () => {
    const r = await appLock.removePin(pin)
    setPin('')
    if (!r.ok) return setMessage(r.waitSeconds ? w.wait(r.waitSeconds) : w.wrong)
    setHas(false); setMessage(w.removed)
  })
  const field = (label: string, value: string, set: (v: string) => void) => (
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} secureTextEntry keyboardType="number-pad" maxLength={6}
      autoComplete="off" importantForAutofill="no" value={value} onChangeText={(v) => set(v.replace(/\D/g, ''))} style={s.input} />
  )
  if (has === undefined) return message ? <Notice>{message}</Notice> : null
  return (
    <View style={{ padding: 16, gap: 10 }}>
      {has ? (
        <>
          <T style={s.strong}>{w.hasPin}</T>
          {field(w.current, pin, setPin)}
          <Button kind="secondary" title={w.remove} disabled={busy || pin.length !== 6} onPress={remove} />
        </>
      ) : (
        <>
          <Notice>{w.noPin}</Notice>
          {field(w.newPin, pin, setPin)}
          {field(w.repeat, again, setAgain)}
          <Muted>{w.pinWarn}</Muted>
          <Button title={w.set} disabled={busy || !pin} onPress={save} />
        </>
      )}
      {message ? <View accessibilityLiveRegion="polite"><T>{message}</T></View> : null}
    </View>
  )
}
