import { ApiError } from './services'

export type Reviewer = { name: string; role: string; date: string }
export type KnowledgeCard = {
  slug: string
  topic: string
  title: string
  summary: string
  body: string[]
  risk_class: string
  source: string
  reviewers: Reviewer[]
  review_expires_at: string | null
  synthetic: boolean
}
export type CardListItem = { slug: string; topic: string; title: string; summary: string }
export type AskOutcome = 'answered' | 'cards' | 'fallback' | 'off_topic' | 'emergency' | 'refused' | 'unavailable'
export type Source = {
  n: number; chunk_id: string; title: string; issuer: string; page: number | null; section: string | null
  language: string; category: string; publication_date: string | null; last_verified_at: string | null
  review_status: string; source_url: string | null; excerpt: string
}
export type AskResponse = { outcome: AskOutcome; message: string; language?: string; sources?: Source[]; notices?: string[]; cards: KnowledgeCard[] }
export type ChatLanguage = 'auto' | 'en' | 'am'

export async function listCards(): Promise<CardListItem[]> {
  const r = await fetch('/api/v1/knowledge/cards')
  if (!r.ok) throw new ApiError(r.status)
  return r.json()
}

export async function getCard(slug: string): Promise<KnowledgeCard> {
  const r = await fetch(`/api/v1/knowledge/cards/${encodeURIComponent(slug)}`)
  if (!r.ok) throw new ApiError(r.status)
  return r.json()
}

const HEADERS = { 'Content-Type': 'application/json', 'X-Kelela-Client': '1' }

// POST so the question never appears in a URL. The server neither stores nor logs it.
export async function ask(question: string, language: ChatLanguage = 'auto'): Promise<AskResponse> {
  const r = await fetch('/api/v1/assistant/chat', { method: 'POST', headers: HEADERS, body: JSON.stringify({ question, language }) })
  if (!r.ok) throw new ApiError(r.status)
  const data = await r.json()
  return { ...data, cards: data.cards ?? [] }
}

// Content-free: only the kind of problem, the language and source chunk ids. Never the question.
export async function sendFeedback(kind: 'helpful' | 'not_helpful' | 'wrong_language' | 'wrong_answer', language: 'en' | 'am', chunkIds: string[]): Promise<void> {
  const r = await fetch('/api/v1/assistant/feedback', { method: 'POST', headers: HEADERS, body: JSON.stringify({ kind, language, chunk_ids: chunkIds }) })
  if (!r.ok) throw new ApiError(r.status)
}

// Optional voice input. The recording goes to the server for this one request and is not kept.
export async function transcribe(audio: Blob, language: ChatLanguage): Promise<string> {
  const r = await fetch(`/api/v1/assistant/transcribe?language=${language}`, {
    method: 'POST', headers: { 'Content-Type': audio.type.split(';')[0] || 'audio/webm', 'X-Kelela-Client': '1' }, body: audio,
  })
  if (!r.ok) throw new ApiError(r.status)
  return (await r.json()).transcript as string
}

// Read-aloud for devices with no Amharic voice. Only the answer text is sent; nothing is kept.
export async function speech(text: string): Promise<Blob> {
  const r = await fetch('/api/v1/assistant/speech', { method: 'POST', headers: HEADERS, body: JSON.stringify({ text }) })
  if (!r.ok) throw new ApiError(r.status)
  return r.blob()
}
