import { router } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { ONLINE } from '@web/content/onlineTools'
import { IMAGE_SERVICES, PLATFORMS } from '@web/content/platforms'
import { useLang } from '../src/lang'
import { MOBILE } from '../src/strings'
import { Button, Card, Chip, H, Muted, Notice, Screen, T, s } from '../src/ui'

const TABS = ['tabNow', 'tabReport', 'tabSecure'] as const

export default function Online() {
  const { bundle, lang } = useLang()
  const co = bundle.content.onlineAbuse
  const o = ONLINE[lang]
  const [tab, setTab] = useState<(typeof TABS)[number]>('tabNow')
  const [open, setOpen] = useState('')
  const [ticked, setTicked] = useState<string[]>([])
  const toggle = (x: string) => setTicked((all) => (all.includes(x) ? all.filter((y) => y !== x) : [...all, x]))
  const checklist = (items: string[]) => items.map((x) => (
    <Button key={x} kind="secondary" icon={ticked.includes(x) ? 'checkbox' : 'square-outline'} title={x} onPress={() => toggle(x)} />
  ))
  return (
    <Screen back title={co.heading} intro={co.intro}>
      <Notice>{bundle.content.reviewNotice}</Notice>
      <View style={s.chips}>{TABS.map((k) => <Chip key={k} title={o[k]} selected={tab === k} onPress={() => setTab(k)} />)}</View>
      {tab === 'tabNow' ? (
        <>
          <H>{co.legend}</H>
          {co.topics.map((x) => (
            <Card key={x.id}>
              <Button kind="secondary" title={x.title} onPress={() => setOpen(open === x.id ? '' : x.id)} />
              {open === x.id ? checklist(x.steps) : null}
            </Card>
          ))}
        </>
      ) : null}
      {tab === 'tabReport' ? (
        <>
          <Notice>{o.reportFirst} {o.leaves}</Notice>
          {PLATFORMS.map((p) => (
            <Card key={p.name}>
              <T style={s.strong}>{p.name}</T>
              <Muted>{o[p.how]}</Muted>
              <Button kind="secondary" icon="open-outline" title={`${o.open}: ${p.name}`} onPress={() => Linking.openURL(p.url)} />
            </Card>
          ))}
          <H>{o.imagesHeading}</H>
          {IMAGE_SERVICES.map((x) => (
            <Card key={x.name}>
              <Muted>{o[x.who]}</Muted>
              <Button kind="secondary" icon="open-outline" title={x.name} onPress={() => Linking.openURL(x.url)} />
            </Card>
          ))}
          <Muted>{o.imagesNote}</Muted>
        </>
      ) : null}
      {tab === 'tabSecure' ? (
        <>
          <Notice>{o.secureWarn}</Notice>
          {checklist(o.secure)}
        </>
      ) : null}
      <Card>
        <T>{co.legal}</T>
        <Button icon="lock-closed-outline" title={MOBILE[lang].vaultTitle} onPress={() => router.push('/record')} />
      </Card>
    </Screen>
  )
}
