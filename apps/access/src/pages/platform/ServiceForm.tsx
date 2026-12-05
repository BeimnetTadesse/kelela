import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import * as api from '../../api/platform'
import { Chip, FormCard, FormSection } from '../../components/staffUi'

const LANGS: [string, string][] = [['en', 'English'], ['am', 'Amharic'], ['om', 'Afaan Oromoo'], ['ti', 'Tigrinya']]
const CONTACT: [string, string][] = [['phone_call', 'Phone call'], ['sms', 'Text message'], ['in_person', 'In person']]
const ACCESS: [string, string][] = [['appointment', 'By appointment'], ['walk_in', 'Walk in'], ['walk_in_or_appointment', 'Walk in or appointment']]
const label = (s: string) => s.replace(/_/g, ' ')

const EMPTY: Omit<api.ServiceInput, 'organisation_id'> = {
  name: 'FICTIONAL ', category: 'counselling', summary: '', offers: '', serves: '', regions: [], covers_all_regions: false, languages: ['en'],
  access_mode: 'appointment', cost: 'Sample entry: free.', hours: null, accessibility: null, safe_contact: [], how_to_reach: '', locality: null, accepts_requests: true,
}

function toggle(list: string[], v: string) { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v] }

export default function ServiceForm({ orgs, existing, onDone }: { orgs: api.Org[]; existing?: api.ServiceFull; onDone: () => void }) {
  const qc = useQueryClient()
  const regions = useQuery({ queryKey: ['regions'], queryFn: api.regions, staleTime: 300_000 })
  const [orgId, setOrgId] = useState(existing?.organisation_id ?? orgs[0]?.id ?? '')
  const [f, setF] = useState<Omit<api.ServiceInput, 'organisation_id'>>(existing ? { ...existing } : EMPTY)
  const [note, setNote] = useState<string | null>(null)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))
  const save = useMutation<api.ServiceFull, api.PlatformError>({
    mutationFn: () => {
      const body = { ...f, hours: f.hours || null, accessibility: f.accessibility || null, locality: f.locality || null }
      return existing ? api.editService(existing.id, body) : api.createService({ ...body, organisation_id: orgId })
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['services'] }); void qc.invalidateQueries({ queryKey: ['orgs'] })
      if (r.needs_reverification) setNote('Saved. Because contact or reach details changed, this service is hidden from survivors until it is verified again.')
      else if (!existing) setNote('Created as a draft. It stays hidden from survivors until you verify it.')
      else onDone()
      if (!existing) setTimeout(onDone, 2500)
    },
  })
  const text = (k: 'name' | 'summary' | 'offers' | 'serves' | 'cost' | 'how_to_reach', title: string, long = false) => (
    <label className="block"><span className="k-label">{title}</span>
      {long ? <textarea required value={f[k]} onChange={(e) => set(k, e.target.value)} rows={3} className="k-input w-full" />
        : <input required value={f[k]} onChange={(e) => set(k, e.target.value)} className="k-input w-full" />}</label>
  )
  return (
    <FormCard
      onSubmit={(e) => { e.preventDefault(); setNote(null); save.mutate() }}
      label={existing ? 'Edit service' : 'Add service'}
      title={existing ? `Edit ${existing.name}` : 'Add a service'}
      intro="A new service starts as a hidden draft. It reaches survivors only after a named person verifies it. Changing contact, reach or name later hides it again until it is re-verified."
      footer={<>
        <button type="submit" disabled={save.isPending} className="k-btn k-btn-primary">{existing ? 'Save changes' : 'Create service'}</button>
        <button type="button" onClick={onDone} className="k-btn k-btn-secondary">Cancel</button>
      </>}
    >
      <div className="space-y-4 empty:hidden">
        {save.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{save.error.detail ?? 'That was not allowed or could not be completed.'}</p>}
        {note && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{note}</p>}
      </div>
      <FormSection n={1} title="Who and what" hint="Name, organisation and the kind of help.">
        {!existing && (
          <label className="block"><span className="k-label">Organisation</span>
            <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className="k-input w-full">
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        )}
        {text('name', 'Service name (must contain FICTIONAL)')}
        <label className="block"><span className="k-label">Kind of help</span>
          <select value={f.category} onChange={(e) => set('category', e.target.value)} className="k-input w-full">
            {api.CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></label>
        {text('summary', 'Short summary')}
        {text('offers', 'Services offered', true)}
        {text('serves', 'Who it is for and eligibility', true)}
      </FormSection>
      <FormSection n={2} title="Where and in which language" hint="Only places and languages the service really covers.">
        <fieldset className="space-y-2"><legend className="k-label">Regions</legend>
          <div className="flex flex-wrap gap-2">
            <Chip checked={f.covers_all_regions} onChange={(v) => set('covers_all_regions', v)}>Whole country</Chip>
            {!f.covers_all_regions && regions.data?.map((r) => (
              <Chip key={r.slug} checked={f.regions.includes(r.slug)} onChange={() => set('regions', toggle(f.regions, r.slug))}>{r.name}</Chip>))}
          </div>
        </fieldset>
        <label className="block"><span className="k-label">City or town (not for shelters)</span>
          <input value={f.locality ?? ''} disabled={f.category === 'shelter'} onChange={(e) => set('locality', e.target.value)} className="k-input w-full disabled:bg-slate-100" /></label>
        <fieldset className="space-y-2"><legend className="k-label">Languages</legend>
          <div className="flex flex-wrap gap-2">{LANGS.map(([v, l]) => <Chip key={v} checked={f.languages.includes(v)} onChange={() => set('languages', toggle(f.languages, v))}>{l}</Chip>)}</div></fieldset>
      </FormSection>
      <FormSection n={3} title="Access and contact" hint="How people get there, what it costs and how to reach it.">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block"><span className="k-label">How people get there</span>
            <select value={f.access_mode} onChange={(e) => set('access_mode', e.target.value)} className="k-input w-full">
              {ACCESS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          {text('cost', 'Cost')}
        </div>
        <label className="block"><span className="k-label">Opening hours (only if confirmed)</span>
          <input value={f.hours ?? ''} onChange={(e) => set('hours', e.target.value)} className="k-input w-full" /></label>
        <fieldset className="space-y-2"><legend className="k-label">Safe ways to contact the survivor</legend>
          <div className="flex flex-wrap gap-2">{CONTACT.map(([v, l]) => <Chip key={v} checked={f.safe_contact.includes(v)} onChange={() => set('safe_contact', toggle(f.safe_contact, v))}>{l}</Chip>)}</div></fieldset>
        {text('how_to_reach', 'How to reach the service directly (no digits in this prototype)', true)}
      </FormSection>
      <FormSection n={4} title="Requests through KELELA" hint="Whether survivors can ask this service to contact them.">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <Chip checked={f.accepts_requests && f.category !== 'child_protection'} disabled={f.category === 'child_protection'} onChange={(v) => set('accepts_requests', v)}>
            Accepts contact requests through KELELA{f.category === 'child_protection' ? ' (never for child protection)' : ''}
          </Chip>
        </div>
      </FormSection>
    </FormCard>
  )
}
