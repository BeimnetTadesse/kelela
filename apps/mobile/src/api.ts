import { File } from 'expo-file-system'
import { fetch as send } from 'expo/fetch'
import { Platform } from 'react-native'
import type { AskResponse, ChatLanguage } from '@web/api/guide'
import { ApiError, type Region, type SearchFilters, type ServiceCard, type ServiceDetail } from '@web/api/services'

// Same backend as the website. In development the Android emulator reaches this computer at 10.0.2.2.
// A built app must be given an https address: a survivor's questions are never sent unencrypted.
const configured = process.env.EXPO_PUBLIC_API_URL ?? ''
const devDefault = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://127.0.0.1:8000'
export const API_URL = __DEV__ ? configured || devDefault : configured.startsWith('https://') ? configured : ''

async function request<T>(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  if (!API_URL) throw new ApiError(0)
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 45000)
  try {
    const r = await fetch(API_URL + path, {
      signal: abort.signal,
      ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }),
    })
    if (!r.ok) throw new ApiError(r.status)
    return (r.status === 204 ? undefined : await r.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

export function searchServices(f: SearchFilters) {
  const body = Object.fromEntries(Object.entries({ ...f, q: f.q.trim() }).filter(([, v]) => v))
  return request<{ count: number; items: ServiceCard[] }>('/api/v1/services/search', body)
}
export const getService = (id: string) => request<ServiceDetail>(`/api/v1/services/${encodeURIComponent(id)}`)
export const getRegions = () => request<Region[]>('/api/v1/regions')
export const ask = (question: string, language: ChatLanguage) =>
  request<AskResponse>('/api/v1/assistant/chat', { question, language }, GUIDE_HEADERS)

const GUIDE_HEADERS = { 'X-Kelela-Client': '1' }
// Content-free: only the kind of problem, the language and source ids. Never the question.
export async function rate(kind: 'helpful' | 'not_helpful' | 'wrong_language' | 'wrong_answer', language: 'en' | 'am', chunkIds: string[]) {
  await request('/api/v1/assistant/feedback', { kind, language, chunk_ids: chunkIds }, GUIDE_HEADERS)
}
// Optional voice input. The recording goes to the server for this one request and is not kept.
export async function transcribe(uri: string, language: ChatLanguage): Promise<string> {
  if (!API_URL) throw new ApiError(0)
  const r = await send(`${API_URL}/api/v1/assistant/transcribe?language=${language}`, {
    method: 'POST', headers: { 'Content-Type': 'audio/mp4', ...GUIDE_HEADERS }, body: await new File(uri).bytes(),
  })
  if (!r.ok) throw new ApiError(r.status)
  return ((await r.json()) as { transcript: string }).transcript
}
