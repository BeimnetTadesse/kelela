import { Tabs } from 'expo-router'
import { useLang } from '../../src/lang'
import { MOBILE } from '../../src/strings'
import { c } from '../../src/theme'
import { Icon, type IconName } from '../../src/ui'

export default function TabsLayout() {
  const { t, lang } = useLang()
  const tab = (title: string, icon: IconName) => ({
    title,
    tabBarIcon: ({ focused }: { focused: boolean }) => <Icon name={icon} color={focused ? c.primary : c.muted} />,
  })
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.primary, tabBarInactiveTintColor: c.muted, tabBarHideOnKeyboard: true, tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line }, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" options={tab(t.nav.home, 'home-outline')} />
      <Tabs.Screen name="services" options={tab(MOBILE[lang].services, 'location-outline')} />
      <Tabs.Screen name="record" options={tab(MOBILE[lang].record, 'lock-closed-outline')} />
      <Tabs.Screen name="more" options={tab(MOBILE[lang].more, 'menu-outline')} />
    </Tabs>
  )
}
