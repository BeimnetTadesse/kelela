import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { readPlan, reminders, type Plan } from './core'
import { sweepEvidence } from './evidence'

// The plan (who, number, message) is saved on the phone only while a timer is set, so that it is still there if the
// app is closed. It is deleted when she says she is safe or cancels.
const KEY = 'checkin'
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }
export const loadPlan = () => SecureStore.getItemAsync(KEY, options).then(readPlan, () => null)

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
})

// The reminder can be seen on the lock screen. It uses the words she chose, which should mean something only to her.
// No pop-up over other apps: it sits quietly with the other notifications.
const CHANNEL = 'stars'

/** Returns false if reminders are not allowed: the timer still runs, but only shows inside the app. */
async function remind(plan: Plan): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync()
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Lumi', importance: Notifications.AndroidImportance.DEFAULT })
  if (!(await Notifications.requestPermissionsAsync()).granted) return false
  for (const at of reminders(plan, Date.now())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Lumi', body: plan.reminder || 'Your stars are waiting ⭐' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    })
  }
  return true
}

/** Saved first, then again with whether reminders could be set, so the screen can keep saying if they could not. */
export async function startPlan(plan: Plan): Promise<Plan> {
  const save = (p: Plan) => SecureStore.setItemAsync(KEY, JSON.stringify(p), options)
  await save(plan)
  const saved = { ...plan, reminded: await remind(plan).catch(() => false) }
  await save(saved)
  return saved
}

export async function endPlan() {
  await SecureStore.deleteItemAsync(KEY, options)
  sweepEvidence()
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined)
  await Notifications.dismissAllNotificationsAsync().catch(() => undefined)
}
