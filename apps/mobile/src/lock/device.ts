import * as Crypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { createAppLock } from './core'

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }

export const appLock = createAppLock({
  secrets: {
    get: (k) => SecureStore.getItemAsync(k, options),
    set: (k, v) => SecureStore.setItemAsync(k, v, options),
    remove: (k) => SecureStore.deleteItemAsync(k, options),
  },
  randomHex: (n) => Array.from(Crypto.getRandomBytes(n), (x) => x.toString(16).padStart(2, '0')).join(''),
  sha256: (text) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  now: () => Date.now(),
})
