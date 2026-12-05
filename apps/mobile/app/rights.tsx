import { router } from 'expo-router'
import { useState } from 'react'
import { Linking, TextInput, View } from 'react-native'
import { CITE_NAME, RIGHTS_TEXT, SOURCE_BY_ID, TOPICS, searchTopics, type Cite } from '@web/content/rights'
import { useLang } from '../src/lang'
import { Button, Card, H, Muted, Notice, Screen, T, s } from '../src/ui'

export default function Rights() {
  const { lang, t } = useLang()
  const r = RIGHTS_TEXT[lang]
  const ui = r.ui
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState('')
  const [more, setMore] = useState(false)
  const found = searchTopics(query, lang)

  const points = (items: string[], cites: Cite[]) => items.map((text, i) => (
    <View key={text} style={{ gap: 4 }}>
      <T>• {text}</T>
      {cites[i].src.length ? cites[i].src.map((id, n) => (
        <Muted key={id} accessibilityRole="link" onPress={() => Linking.openURL(SOURCE_BY_ID[id].url)} style={{ textDecorationLine: 'underline' }}>
          {CITE_NAME[id]}{cites[i].art ? `, Art. ${cites[i].art.split('; ')[n] ?? cites[i].art}` : ''} ↗
        </Muted>
      )) : <Muted>{ui.general}</Muted>}
    </View>
  ))

  return (
    <Screen back title={ui.heading} intro={ui.intro}>
      <Notice>{ui.notAdvice} {ui.reviewStatus} {ui.draftTranslation}</Notice>
      <TextInput style={s.input} accessibilityLabel={ui.searchLabel} placeholder={ui.searchPlaceholder} value={query} onChangeText={setQuery} autoComplete="off" />
      <Muted>{ui.searchPrivate}</Muted>
      {found.length === 0 ? <T>{ui.noResults}</T> : null}
      {(found.length ? found : TOPICS).map((topic) => {
        const x = r.topics[topic.id]
        const isOpen = open === topic.id
        return (
          <Card key={topic.id}>
            <Button kind="secondary" title={`${x.title} ${isOpen ? '▲' : '▼'}`} onPress={() => { setOpen(isOpen ? '' : topic.id); setMore(false) }} />
            <Muted>{x.short}</Muted>
            {isOpen ? (
              <>
                <H>{ui.glance}</H>
                {x.glance.map((g) => <T key={g}>• {g}</T>)}
                <H>{ui.myth}</H>
                <T>“{x.myth}”</T>
                <T><T style={s.strong}>{ui.fact}: </T>{x.fact}</T>
                <Button kind="secondary" title={`${ui.more} ${more ? '▲' : '▼'}`} onPress={() => setMore((v) => !v)} />
                {more ? (
                  <>
                    <H>{ui.law}</H>
                    {points(x.law, topic.law)}
                    <H>{ui.rights}</H>
                    {points(x.rights, topic.rights)}
                    <H>{ui.limits}</H>
                    {points(x.limits, topic.limits)}
                    <Muted>{ui.sourceNote}</Muted>
                  </>
                ) : null}
                <Button title={t.nav.findServices} onPress={() => router.push('/services')} />
              </>
            ) : null}
          </Card>
        )
      })}
      <Muted>{ui.danger}</Muted>
    </Screen>
  )
}
