import { router } from 'expo-router'
import { useState } from 'react'
import { useLang } from '../src/lang'
import { Button, Card, H, Muted, Notice, Screen, T, s } from '../src/ui'

// Which one is open is kept in memory only.
export default function Happening() {
  const { bundle, t } = useLang()
  const h = bundle.content.happening
  const [open, setOpen] = useState('')
  return (
    <Screen back title={h.heading} intro={h.intro}>
      <Notice>{bundle.content.reviewNotice}</Notice>
      {h.groups.map((g) => (
        <Card key={g.id}>
          <Button kind="secondary" title={`${g.title} ${open === g.id ? '▲' : '▼'}`} onPress={() => setOpen(open === g.id ? '' : g.id)} />
          {open === g.id ? (
            <>
              {g.examples.map((x) => <T key={x}>• {x}</T>)}
              <T>{g.options}</T>
              <Button title={t.nav.findServices} onPress={() => router.push('/services')} />
              {g.extra === 'online' ? <Button kind="secondary" title={h.onlineLink} onPress={() => router.push('/online')} /> : null}
            </>
          ) : null}
        </Card>
      ))}
      <Card>
        <H>{h.under18.heading}</H>
        <T>{h.under18.body}</T>
        <Muted style={s.muted}>{h.under18.reporting}</Muted>
      </Card>
      <Muted>{h.noRecord}</Muted>
    </Screen>
  )
}
