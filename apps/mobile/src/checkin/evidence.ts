// Chosen files from the locked record, attached to an email or a picture message that SHE sends. The copies are written only when she
// asks to send, after her record PIN, and they are NOT encrypted. They are deleted when the timer ends, before the
// next send, and when the app is started again: not at once, because the mail app may still be reading them.
import { Directory, File, Paths } from 'expo-file-system'
import { getContentUriAsync } from 'expo-file-system/legacy'
import * as MailComposer from 'expo-mail-composer'
import * as SMS from 'expo-sms'
import { Platform } from 'react-native'
import type { Entry } from '../vault/core'
import { vault } from '../vault/device'
import { fileNames } from '../vault/export'

const folder = () => new Directory(Paths.cache, 'checkin')

export function sweepEvidence() {
  try {
    if (folder().exists) folder().delete()
  } catch { /* nothing to remove */ }
}
sweepEvidence()

/** Entries that have a photo, screenshot or recording. */
export const filesOf = async (key: string): Promise<Entry[]> => (await vault.list(key)).filter((e) => e.picture)

export const canEmail = () => MailComposer.isAvailableAsync().catch(() => false)
export const canText = () => SMS.isAvailableAsync().catch(() => false)

/** Writes readable copies of the chosen entries that are still in the record. */
async function copies(key: string, ids: string[]): Promise<{ file: File; name: string; mime: string }[]> {
  const entries = (await filesOf(key)).filter((e) => ids.includes(e.id))
  if (!entries.length) return []
  sweepEvidence()
  folder().create({ intermediates: true })
  const names = fileNames(entries)
  const out: { file: File; name: string; mime: string }[] = []
  for (const e of entries) {
    const name = names.get(e.id)!
    const file = new File(folder(), name)
    file.create()
    await file.write(await vault.picture(key, e.id))
    out.push({ file, name, mime: e.picture!.mime })
  }
  return out
}

/** Opens the mail app with everything filled in. The app cannot know whether she then presses send. */
export async function emailFiles(key: string, ids: string[], email: string, subject: string, body: string): Promise<number> {
  const made = await copies(key, ids)
  if (made.length) await MailComposer.composeAsync({ recipients: [email], subject, body, attachments: made.map((c) => c.file.uri) })
  return made.length
}

/** Opens the messaging app with ONE file as a picture message: Android attaches only one this way. */
export async function textFile(key: string, id: string, phone: string, body: string): Promise<boolean> {
  const [made] = await copies(key, [id])
  if (!made) return false
  // Another app may read the copy only through a content address.
  const uri = Platform.OS === 'android' ? await getContentUriAsync(made.file.uri) : made.file.uri
  await SMS.sendSMSAsync([phone.replace(/ /g, '')], body, { attachments: { uri, mimeType: made.mime, filename: made.name } })
  return true
}
