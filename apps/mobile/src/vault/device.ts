import * as Crypto from 'expo-crypto'
import { Directory, File, Paths } from 'expo-file-system'
import * as SecureStore from 'expo-secure-store'
import { createVault } from './core'

// App-private storage. Android cloud backup is switched off in app.json (allowBackup: false).
const folder = () => new Directory(Paths.document, 'r')
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }

export const vault = createVault({
  secrets: {
    get: (k) => SecureStore.getItemAsync(k, options),
    set: (k, v) => SecureStore.setItemAsync(k, v, options),
    remove: (k) => SecureStore.deleteItemAsync(k, options),
  },
  files: {
    async read(name) {
      const f = new File(folder(), name)
      return f.exists ? f.bytes() : null
    },
    async write(name, data) {
      const dir = folder()
      if (!dir.exists) dir.create({ intermediates: true })
      await new File(dir, name).write(data)
    },
    async remove(name) {
      const f = new File(folder(), name)
      if (f.exists) f.delete()
    },
    async removeAll() {
      const dir = folder()
      if (dir.exists) dir.delete()
    },
  },
  box: {
    newKey: async () => (await Crypto.AESEncryptionKey.generate(Crypto.AESKeySize.AES256)).encoded('base64'),
    async seal(data, key) {
      const sealed = await Crypto.aesEncryptAsync(data, await Crypto.AESEncryptionKey.import(key, 'base64'))
      return sealed.combined()
    },
    async open(data, key) {
      return Crypto.aesDecryptAsync(Crypto.AESSealedData.fromCombined(data), await Crypto.AESEncryptionKey.import(key, 'base64'))
    },
  },
  randomHex: (n) => hex(Crypto.getRandomBytes(n)),
  sha256: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  sha256Bytes: async (data) => hex(new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, new Uint8Array(data)))),
  now: () => Date.now(),
})
