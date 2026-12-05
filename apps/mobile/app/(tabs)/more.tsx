import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ABOUT } from '@web/content/about'
import { useLang } from '../../src/lang'
import { listReferrals } from '../../src/requests'
import { checkinText, MOBILE, settingsText } from '../../src/strings'
import { Row, Screen } from '../../src/ui'

export default function More() {
  const { t, lang, bundle } = useLang()
  const w = settingsText(lang)
  // As on the website, "My requests" appears only once a request has been made.
  const [hasRequests, setHasRequests] = useState(false)
  useFocusEffect(useCallback(() => {
    let live = true
    listReferrals().then((l) => { if (live) setHasRequests(l.length > 0) }, () => undefined)
    return () => { live = false }
  }, []))
  return (
    <Screen title={MOBILE[lang].more}>
      {hasRequests ? <Row icon="send-outline" title={bundle.myRequests.heading} onPress={() => router.push('/requests')} /> : null}
      <Row icon="timer-outline" title={checkinText(lang).title} text={checkinText(lang).row} onPress={() => router.push('/checkin')} />
      <Row icon="settings-outline" title={w.title} text={w.row} onPress={() => router.push('/settings')} />
      <Row icon="alert-circle-outline" title={t.nav.whatsHappening} onPress={() => router.push('/happening')} />
      <Row icon="phone-portrait-outline" title={t.nav.onlineAbuse} onPress={() => router.push('/online')} />
      <Row icon="scale-outline" title={t.nav.rights} onPress={() => router.push('/rights')} />
      <Row icon="information-circle-outline" title={ABOUT[lang].nav} onPress={() => router.push('/about')} />
    </Screen>
  )
}
