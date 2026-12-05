// Writes the chosen copies into a folder the survivor picks with the phone's own folder picker. Nothing is sent
// anywhere. The copies are NOT encrypted: that is the point of exporting, and the screen says so first.
import { Directory } from 'expo-file-system'
import type { Entry, Integrity } from './core'
import { vault } from './device'
import { fileNames, folderName, report, type ExportWords } from './export'

export type ExportResult = 'done' | 'cancelled' | 'partial'

export async function exportEntries(key: string, entries: Entry[], words: ExportWords, details: boolean, when: (iso: string) => string, stillAllowed: () => boolean): Promise<ExportResult> {
  let root: Directory
  try {
    root = await Directory.pickDirectoryAsync()
  } catch {
    return 'cancelled'
  }
  if (!stillAllowed()) return 'cancelled' // she hid or locked the app meanwhile: write nothing
  let written = 0
  try {
    const folder = root.createDirectory(folderName(new Date()))
    const names = fileNames(entries)
    const checks: Record<string, Integrity> = {}
    for (const e of entries) {
      if (!e.picture) continue
      if (!stillAllowed()) return written ? 'partial' : 'cancelled'
      checks[e.id] = await vault.verify(key, e.id)
      await folder.createFile(names.get(e.id)!, e.picture.mime).write(await vault.picture(key, e.id))
      written += 1
    }
    if (!stillAllowed()) return written ? 'partial' : 'cancelled'
    await folder.createFile('details.txt', 'text/plain').write(report(entries, words, details, checks, when))
    return 'done'
  } catch {
    return 'partial'
  }
}
