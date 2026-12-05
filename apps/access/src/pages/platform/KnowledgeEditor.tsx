import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import * as api from '../../api/platform'
import { FormCard, FormSection, Hint } from '../../components/staffUi'

const label = (s: string) => s.replace(/_/g, ' ')
const ErrLine = ({ e }: { e: api.PlatformError | null }) =>
  e ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 text-red-900 p-3 text-sm">{e.detail ?? 'That was not allowed or could not be completed.'}</p> : null
const field = 'k-input w-full'

const BLANK: api.CardInput = { slug: '', language: 'en', topic: 'support', title: '', summary: '', body: '', keywords: '', risk_class: 'general', source_id: null }

/** Author a new card, or edit an existing one. Saving a changed text unpublishes the card until it is re-reviewed. */
export function CardForm({ existingId, onDone }: { existingId?: string; onDone: () => void }) {
  const qc = useQueryClient()
  const src = useQuery({ queryKey: ['sources'], queryFn: api.sources })
  const loaded = useQuery({ queryKey: ['card-edit', existingId], queryFn: () => api.cardForEdit(existingId!), enabled: !!existingId, gcTime: 0 })
  const [f, setF] = useState<api.CardInput | null>(existingId ? null : BLANK)
  const [note, setNote] = useState<string | null>(null)
  const form = f ?? (loaded.data ? { ...loaded.data } as api.CardInput : null)
  const set = <K extends keyof api.CardInput>(k: K, v: api.CardInput[K]) => setF({ ...(form as api.CardInput), [k]: v })
  const save = useMutation<api.CardFull, api.PlatformError>({
    mutationFn: () => {
      const b = form as api.CardInput
      if (!existingId) return api.createCard(b)
      return api.editCard(existingId, { topic: b.topic, title: b.title, summary: b.summary, body: b.body, keywords: b.keywords, risk_class: b.risk_class, source_id: b.source_id })
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['cards'] }); void qc.invalidateQueries({ queryKey: ['sources'] })
      setNote(!existingId ? 'Saved as a draft. It reaches survivors only after review and publishing.'
        : r.unpublished ? 'Saved. The text changed, so the card is no longer shown to survivors and needs a new review by other people.'
        : r.status === 'draft' && r.changed?.length ? 'Saved. The text changed, so it needs a new review by other people.' : 'Saved.')
      setTimeout(onDone, 2500)
    },
  })
  if (!form) return <p role="status">Loading...</p>
  const roles = form.risk_class === 'legal' ? 'GBV practitioner and lawyer' : form.risk_class === 'clinical' ? 'GBV practitioner and clinician' : 'GBV practitioner'
  return (
    <FormCard
      label={existingId ? 'Edit card' : 'New card'}
      title={existingId ? `Edit ${form.title}` : 'Write a new card'}
      intro="No numbers, no promises of anonymity or guaranteed safety, and no orders to leave, report or confront. Phone numbers belong in the verified directory. You become the author, so you cannot review this card."
      onSubmit={(e) => { e.preventDefault(); setNote(null); save.mutate() }}
      footer={<>
        <button type="submit" disabled={save.isPending} className="k-btn k-btn-primary">{existingId ? 'Save changes' : 'Save draft'}</button>
        <button type="button" onClick={onDone} className="k-btn k-btn-secondary">Close</button>
        <span className="ml-auto text-sm text-slate-600">Needs review by: {roles}{form.language !== 'en' ? ' and a native speaker' : ''}</span>
      </>}
    >
      <div className="space-y-4 empty:hidden">
        <ErrLine e={save.error} />
        {note && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{note}</p>}
      </div>
      <FormSection n={1} title="Identity" hint="Where the card lives and how risky its content is. Risk class decides who must review.">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block"><span className="k-label">Slug (web address part)</span>
            <input required disabled={!!existingId} value={form.slug} onChange={(e) => set('slug', e.target.value)} className={`${field} disabled:bg-slate-100`} /></label>
          <label className="block"><span className="k-label">Language</span>
            <select disabled={!!existingId} value={form.language} onChange={(e) => set('language', e.target.value)} className={`${field} disabled:bg-slate-100`}>
              {[['en', 'English'], ['am', 'Amharic'], ['om', 'Afaan Oromoo'], ['ti', 'Tigrinya']].map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
          <label className="block"><span className="k-label">Topic</span>
            <select value={form.topic} onChange={(e) => set('topic', e.target.value)} className={field}>
              {[...new Set([...api.TOPICS, form.topic])].map((t) => <option key={t} value={t}>{label(t)}</option>)}</select></label>
          <label className="block"><span className="k-label">Risk class (sets who must review)</span>
            <select value={form.risk_class} onChange={(e) => set('risk_class', e.target.value)} className={field}>
              <option value="general">General (GBV practitioner)</option><option value="clinical">Clinical (adds clinician)</option><option value="legal">Legal (adds lawyer)</option></select></label>
        </div>
      </FormSection>
      <FormSection n={2} title="Text" hint="What survivors read. Editing the text cancels earlier approvals.">
        <label className="block"><span className="k-label">Title</span>
          <input required value={form.title} onChange={(e) => set('title', e.target.value)} className={field} /></label>
        <label className="block"><span className="k-label">Summary</span>
          <textarea required rows={2} value={form.summary} onChange={(e) => set('summary', e.target.value)} className={field} /></label>
        <label className="block"><span className="k-label">Body (separate paragraphs with a blank line)</span>
          <textarea required rows={8} value={form.body} onChange={(e) => set('body', e.target.value)} className={`${field} leading-relaxed`} /></label>
        <Hint>{form.body.trim() ? form.body.trim().split(/\n\s*\n/).length : 0} paragraph(s), {form.body.length} characters.</Hint>
      </FormSection>
      <FormSection n={3} title="Search and source" hint="Keywords help the guide find the card. A source is a record only.">
        <label className="block"><span className="k-label">Search keywords (not shown to survivors)</span>
          <input value={form.keywords} onChange={(e) => set('keywords', e.target.value)} className={field} /></label>
        <label className="block"><span className="k-label">Source</span>
          <select value={form.source_id ?? ''} onChange={(e) => set('source_id', e.target.value || null)} className={field}>
            <option value="">No source recorded</option>{src.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
      </FormSection>
    </FormCard>
  )
}

export function SourcesPanel() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['sources'], queryFn: api.sources })
  const me = useQuery({ queryKey: ['platform-me'], queryFn: api.me })
  const [open, setOpen] = useState(false)
  const [n, setN] = useState({ key: '', title: '', publisher: '', note: '' })
  const create = useMutation<api.Source, api.PlatformError>({
    mutationFn: () => api.createSource({ ...n, note: n.note || null }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['sources'] }); setN({ key: '', title: '', publisher: '', note: '' }); setOpen(false) },
  })
  return (
    <section aria-label="Sources" className="k-card space-y-3 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Sources</h2>
          <p className="text-sm text-slate-600">Where card text came from. A source is a record only; it never replaces review.</p></div>
        {me.data?.can_verify && !open && <button type="button" onClick={() => setOpen(true)} className="k-btn k-btn-secondary">Add source</button>}
      </div>
      <ul className="divide-y divide-slate-200 text-sm">{q.data?.map((s) => <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{s.title} ({s.publisher}), {s.card_count} card{s.card_count === 1 ? '' : 's'}</span></li>)}</ul>
      {open && (
        <form aria-label="Add source" className="space-y-3 rounded-xl bg-teal-50 p-4" onSubmit={(e) => { e.preventDefault(); create.mutate() }}>
          <ErrLine e={create.error} />
          <label className="block"><span className="k-label">Key (lowercase, hyphens)</span><input required value={n.key} onChange={(e) => setN({ ...n, key: e.target.value })} className={field} /></label>
          <label className="block"><span className="k-label">Source title</span><input required value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} className={field} /></label>
          <label className="block"><span className="k-label">Publisher</span><input required value={n.publisher} onChange={(e) => setN({ ...n, publisher: e.target.value })} className={field} /></label>
          <label className="block"><span className="k-label">Note</span><input value={n.note} onChange={(e) => setN({ ...n, note: e.target.value })} className={field} /></label>
          <div className="flex gap-2"><button type="submit" disabled={create.isPending} className="k-btn k-btn-primary">Save source</button>
            <button type="button" onClick={() => setOpen(false)} className="k-btn k-btn-secondary">Cancel</button></div>
        </form>
      )}
    </section>
  )
}

export function History({ id }: { id: string }) {
  const q = useQuery({ queryKey: ['card-history', id], queryFn: () => api.cardHistory(id) })
  if (!q.data) return null
  return (
    <ul className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700" aria-label="Review history">
      {q.data.length === 0 && <li>No decisions recorded.</li>}
      {q.data.map((d, i) => <li key={i} className="border-l-2 border-teal-300 pl-3">{d.decision} by {d.reviewer} ({label(d.role)}) on {new Date(d.on).toLocaleDateString()}: {d.applies_to_current_text ? 'applies to the current text' : 'older text, no longer counts'}</li>)}
    </ul>
  )
}
