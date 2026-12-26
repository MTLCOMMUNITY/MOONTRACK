import { type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { TRACKS, today } from '@/lib/zero-to-hired'
import { type AdminEntry } from '@/hooks/use-zth-admin'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type Draft = Partial<AdminEntry>

const blank = (): Draft => ({
  kind: 'place',
  tracks: [],
  last_checked_on: today(),
})

function Field({
  label,
  id,
  children,
}: {
  label: string
  id: string
  children: ReactNode
}) {
  return (
    <div className='flex flex-col gap-1.5'>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

function Tick({
  checked,
  onChange,
  children,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  children: ReactNode
}) {
  return (
    <label className='flex min-h-10 items-center gap-2.5 text-sm leading-snug'>
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(!!v)} />
      <span>{children}</span>
    </label>
  )
}

const selectClass =
  'h-10 w-full rounded-full border border-input bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold'

/** Mounted with a key per entry, so it always starts from that entry. */
export function EntryDialog({
  entry,
  onClose,
  onSaved,
}: {
  entry: AdminEntry | null
  onClose: () => void
  onSaved: () => Promise<unknown>
}) {
  const [d, setD] = useState<Draft>(entry ?? blank())
  const [openedByHand, setOpenedByHand] = useState(
    entry?.link_state === 'by_hand'
  )
  const [busy, setBusy] = useState(false)
  const set = (patch: Draft) => setD((x) => ({ ...x, ...patch }))
  const orNull = (v?: string | null) => v?.trim() || null

  async function save(publish: boolean) {
    setBusy(true)
    const row = {
      kind: d.kind,
      name: d.name?.trim() ?? '',
      tracks: d.tracks,
      level: d.level ?? null,
      region: d.region ?? null,
      experience: orNull(d.experience),
      eligibility: d.eligibility ?? null,
      proof: orNull(d.proof),
      proof_url: orNull(d.proof_url),
      no_conflict: !!d.no_conflict,
      pay: orNull(d.pay),
      payout_route: orNull(d.payout_route),
      payout_confirmed: !!d.payout_confirmed,
      requirements: orNull(d.requirements),
      apply_url: d.apply_url?.trim() ?? '',
      closes_on: orNull(d.closes_on),
      last_checked_on: orNull(d.last_checked_on),
      is_preview: !!d.is_preview,
      status: publish ? 'waiting' : 'held',
      ...(openedByHand
        ? { link_state: 'by_hand' }
        : entry && ['by_hand', 'dead'].includes(entry.link_state)
          ? { link_state: 'unchecked' }
          : {}),
    }
    const { data, error } = entry
      ? await supabase
          .from('zth_entries')
          .update(row)
          .eq('id', entry.id)
          .select('status')
          .single()
      : await supabase.from('zth_entries').insert(row).select('status').single()
    setBusy(false)
    if (error) {
      toast.error(
        error.message.includes('zth_entries_kind_url')
          ? 'This place is already on the list.'
          : error.message.includes('check constraint')
            ? 'Fill in the name, and start links with https://'
            : error.message
      )
      return
    }
    toast.success(
      data.status === 'published'
        ? 'Live now'
        : data.status === 'waiting'
          ? 'Approved. It goes live once the link check passes.'
          : 'Saved as held'
    )
    await onSaved()
    onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='max-h-[90svh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{entry ? 'Edit entry' : 'Add entry'}</DialogTitle>
          <DialogDescription>
            It can only go live when everything except pay is filled in.
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-col gap-4'>
          <Field label='Name' id='z-name'>
            <Input
              id='z-name'
              value={d.name ?? ''}
              onChange={(e) => set({ name: e.target.value })}
            />
          </Field>
          <div className='grid gap-4 sm:grid-cols-3'>
            <Field label='Type' id='z-kind'>
              <select
                id='z-kind'
                className={selectClass}
                value={d.kind}
                onChange={(e) =>
                  set({ kind: e.target.value as AdminEntry['kind'] })
                }
              >
                <option value='place'>Takes people regularly</option>
                <option value='job'>Open now</option>
              </select>
            </Field>
            <Field label='Level' id='z-level'>
              <select
                id='z-level'
                className={selectClass}
                value={d.level ?? ''}
                onChange={(e) =>
                  set({
                    level: (e.target.value || null) as AdminEntry['level'],
                  })
                }
              >
                <option value=''>Choose</option>
                <option value='beginner'>Entry level</option>
                <option value='experienced'>Mid level</option>
              </select>
            </Field>
            <Field label='Who can apply' id='z-elig'>
              <select
                id='z-elig'
                className={selectClass}
                value={d.eligibility ?? ''}
                onChange={(e) =>
                  set({
                    eligibility: (e.target.value ||
                      null) as AdminEntry['eligibility'],
                  })
                }
              >
                <option value=''>Choose</option>
                <option value='nigeria'>Nigeria</option>
                <option value='africa'>Africa</option>
                <option value='worldwide'>Worldwide</option>
              </select>
            </Field>
          </div>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Field label='Where the employer is' id='z-region'>
              <select
                id='z-region'
                className={selectClass}
                value={d.region ?? ''}
                onChange={(e) =>
                  set({
                    region: (e.target.value || null) as AdminEntry['region'],
                  })
                }
              >
                <option value=''>Choose</option>
                <option value='nigeria'>Nigeria</option>
                <option value='international'>International</option>
              </select>
            </Field>
            <Field label='Experience asked for' id='z-exp'>
              <Input
                id='z-exp'
                maxLength={40}
                placeholder='No years asked, or 1 year'
                value={d.experience ?? ''}
                onChange={(e) => set({ experience: e.target.value })}
              />
            </Field>
          </div>
          <fieldset className='flex flex-col gap-1'>
            <legend className='mb-1 text-sm font-medium'>Tracks</legend>
            <div className='grid sm:grid-cols-2'>
              {TRACKS.map((t) => (
                <Tick
                  key={t.id}
                  checked={!!d.tracks?.includes(t.id)}
                  onChange={(on) =>
                    set({
                      tracks: on
                        ? [...(d.tracks ?? []), t.id]
                        : (d.tracks ?? []).filter((x) => x !== t.id),
                    })
                  }
                >
                  {t.name}
                </Tick>
              ))}
            </div>
          </fieldset>
          <Field
            label='What the official page says about who can apply'
            id='z-proof'
          >
            <Textarea
              id='z-proof'
              rows={2}
              value={d.proof ?? ''}
              onChange={(e) => set({ proof: e.target.value })}
            />
          </Field>
          <Field label='Link to that official page' id='z-purl'>
            <Input
              id='z-purl'
              type='url'
              placeholder='https://'
              value={d.proof_url ?? ''}
              onChange={(e) => set({ proof_url: e.target.value })}
            />
          </Field>
          <Tick
            checked={!!d.no_conflict}
            onChange={(v) => set({ no_conflict: v })}
          >
            No other official page says something different
          </Tick>
          <Field label='What they ask for' id='z-req'>
            <Textarea
              id='z-req'
              rows={2}
              value={d.requirements ?? ''}
              onChange={(e) => set({ requirements: e.target.value })}
            />
          </Field>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Field label='Pay, if published' id='z-pay'>
              <Input
                id='z-pay'
                value={d.pay ?? ''}
                onChange={(e) => set({ pay: e.target.value })}
              />
            </Field>
            <Field label='How the money reaches Nigeria' id='z-route'>
              <Input
                id='z-route'
                value={d.payout_route ?? ''}
                onChange={(e) => set({ payout_route: e.target.value })}
              />
            </Field>
          </div>
          <Tick
            checked={!!d.payout_confirmed}
            onChange={(v) => set({ payout_confirmed: v })}
          >
            Payment route is confirmed. Leave this off to show “Not confirmed”.
          </Tick>
          <Field label='Direct link to apply' id='z-url'>
            <Input
              id='z-url'
              type='url'
              placeholder='https://'
              value={d.apply_url ?? ''}
              onChange={(e) => {
                set({ apply_url: e.target.value })
                setOpenedByHand(false)
              }}
            />
          </Field>
          <Tick checked={openedByHand} onChange={setOpenedByHand}>
            I opened this link myself and it works
          </Tick>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Field label='Date checked' id='z-checked'>
              <Input
                id='z-checked'
                type='date'
                max={today()}
                value={d.last_checked_on ?? ''}
                onChange={(e) => set({ last_checked_on: e.target.value })}
              />
            </Field>
            <Field label='Closing date, if any' id='z-closes'>
              <Input
                id='z-closes'
                type='date'
                value={d.closes_on ?? ''}
                onChange={(e) => set({ closes_on: e.target.value })}
              />
            </Field>
          </div>
          <Tick
            checked={!!d.is_preview}
            onChange={(v) => set({ is_preview: v })}
          >
            Show as a preview before people unlock (up to 3)
          </Tick>
        </div>
        <DialogFooter>
          <Button
            variant='outline'
            size='lg'
            disabled={busy}
            onClick={() => save(false)}
          >
            Save as held
          </Button>
          <Button size='lg' disabled={busy} onClick={() => save(true)}>
            {busy ? 'Saving…' : 'Approve'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
