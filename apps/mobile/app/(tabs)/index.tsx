import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { stage, type Plan } from '../../src/checkin/core'
import { loadPlan } from '../../src/checkin/device'
import { useChat } from '../../src/chat/Chat'
import { checkinText, MOBILE } from '../../src/strings'
import { useLang } from '../../src/lang'
import { c } from '../../src/theme'
import { Card, H, Icon, Muted, Notice, Row, Screen, T, s } from '../../src/ui'

export default function Home() {
  const { t, lang } = useLang()
  const m = MOBILE[lang]
  const { openChat } = useChat()
  const k = checkinText(lang)
  const [plan, setPlan] = useState<Plan | null>(null)
  useFocusEffect(useCallback(() => { loadPlan().then(setPlan) }, []))
  return (
    <Screen title={t.home.heading} intro={t.home.intro}>
      {plan ? <Row icon="timer-outline" title={stage(plan, Date.now()) === 'due' ? k.homeDue : k.homeRunning} onPress={() => router.push('/checkin')} /> : null}
      <Card style={{ backgroundColor: c.tintSoft }}>
        {t.home.reassure.map((x) => (
          <View key={x} style={s.row}>
            <Icon name="checkmark-circle" size={18} />
            <T style={s.grow}>{x}</T>
          </View>
        ))}
      </Card>
      <Row icon="location-outline" title={t.nav.findServices} text={t.home.startServicesText} onPress={() => router.push('/services')} />
      <Row icon="chatbubble-outline" title={t.nav.guide} text={t.home.startGuideText} onPress={openChat} />
      <Row icon="alert-circle-outline" title={t.nav.whatsHappening} text={t.home.startHappeningText} onPress={() => router.push('/happening')} />
      <Row icon="phone-portrait-outline" title={t.nav.onlineAbuse} text={t.home.onlineText} onPress={() => router.push('/online')} />
      <Row icon="scale-outline" title={t.nav.rights} text={t.home.rightsText} onPress={() => router.push('/rights')} />
      <Row icon="lock-closed-outline" title={m.vaultTitle} text={m.vaultRow} onPress={() => router.push('/record')} />
      <H>{t.home.privacyHeading}</H>
      <Muted>{m.privacy}</Muted>
      <Notice>{t.demoBanner}</Notice>
    </Screen>
  )
}
