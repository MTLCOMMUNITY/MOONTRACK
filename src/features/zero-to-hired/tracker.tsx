import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { IconExternalLink, IconTrash } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import {
  type TrackerItem,
  type TrackerStatus,
  addDays,
  isDue,
  safeUrl,
  today,
} from '@/lib/zero-to-hired'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState, Pill, fmtDate } from '@/components/mt'

const STEPS: { id: TrackerStatus; label: string }[] = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'followed_up', label: 'Followed up' },
  { id: 'replied', label: 'Got a reply' },
]

type Save = (item: TrackerItem) => Promise<void>

function TrackerCard({
  item,
  listed,
  pitch,
  prep,
  onSave,
  onRemove,
}: {
  item: TrackerItem
  listed: boolean
  /** The saved pitch for it, '' when there is none yet, or null when they cannot write one. */
  pitch: string | null
  /** Interview prep is open to them. */
  prep: boolean
  onSave: Save
  onRemove: () => void
}) {
  const [note, setNote] = useState(item.note ?? '')
  const [asking, setAsking] = useState(false)
  const due = isDue(item)

  function move(status: TrackerStatus) {
    const next = { ...item, status }
    if (status === 'saved') {
      next.applied_on = null
      next.follow_up_on = null
    } else {
      next.applied_on ??= today()
      // Suggest a week. They can change it.
      if (status !== item.status && status !== 'replied')
        // With a pitch it is one follow up, 3 days later, and then they move on.
        next.follow_up_on = !pitch
          ? addDays(today(), 7)
          : status === 'applied'
            ? addDays(today(), 3)
            : null
    }
    onSave(next)
  }

  return (
    <article
      className={cn(
        'flex flex-col gap-4 rounded-3xl border bg-white p-5',
        due && 'border-[#e8c9a0]'
      )}
    >
      <div className='flex flex-wrap items-start justify-between gap-2'>
        <h3 className='text-lg leading-snug font-bold'>{item.entry_name}</h3>
        {due && <Pill tone='peach'>Follow up today</Pill>}
      </div>

      <div
        role='group'
        aria-label={`Progress for ${item.entry_name}`}
        className='grid grid-cols-2 gap-1.5 sm:grid-cols-4'
      >
        {STEPS.map((s) => (
          <button
            key={s.id}
            type='button'
            aria-pressed={item.status === s.id}
            onClick={() => move(s.id)}
            className={cn(
              'min-h-11 rounded-full border px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold',
              item.status === s.id
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted'
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {item.status !== 'saved' && (
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor={`a-${item.id}`}>Applied on</Label>
            <Input
              id={`a-${item.id}`}
              type='date'
              value={item.applied_on ?? ''}
              onChange={(e) =>
                onSave({ ...item, applied_on: e.target.value || null })
              }
            />
          </div>
          {item.status !== 'replied' && (
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor={`f-${item.id}`}>Follow up on</Label>
              <Input
                id={`f-${item.id}`}
                type='date'
                value={item.follow_up_on ?? ''}
                onChange={(e) =>
                  onSave({ ...item, follow_up_on: e.target.value || null })
                }
              />
            </div>
          )}
        </div>
      )}

      <div className='flex flex-col gap-1.5'>
        <Label htmlFor={`n-${item.id}`}>Note</Label>
        <Textarea
          id={`n-${item.id}`}
          rows={2}
          maxLength={2000}
          value={note}
          placeholder='What you sent, or what they said'
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => {
            if (note !== (item.note ?? '')) onSave({ ...item, note })
          }}
        />
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        {pitch !== null && (
          <Button asChild variant='outline' size='lg'>
            {pitch ? (
              <Link
                to='/zero-to-hired/pitch'
                search={{
                  id: pitch,
                  show: item.status === 'applied' ? 'followup' : undefined,
                }}
              >
                {item.status === 'applied' ? 'Follow up pitch' : 'Open pitch'}
              </Link>
            ) : (
              <Link to='/zero-to-hired/pitch' search={{ track: item.id }}>
                Write a pitch
              </Link>
            )}
          </Button>
        )}
        {prep && item.status !== 'saved' && (
          <Button asChild variant='outline' size='lg'>
            <Link
              to='/zero-to-hired/interview'
              search={pitch ? { pitch } : { track: item.id }}
            >
              Interview prep
            </Link>
          </Button>
        )}
        {listed ? (
          <Button asChild variant='outline' size='lg'>
            <a
              href={safeUrl(item.entry_url)}
              target='_blank'
              rel='noopener noreferrer'
            >
              Open page <IconExternalLink />
            </a>
          </Button>
        ) : item.entry_url ? (
          <span className='text-sm text-muted-foreground'>
            No longer on the list
          </span>
        ) : null}
        {asking ? (
          <span className='flex items-center gap-1'>
            <Button variant='ghost' size='lg' onClick={() => setAsking(false)}>
              Keep
            </Button>
            <Button variant='destructive' size='lg' onClick={onRemove}>
              Remove
            </Button>
          </span>
        ) : (
          <Button
            variant='ghost'
            size='icon'
            className='ml-auto size-11'
            aria-label={`Remove ${item.entry_name}`}
            onClick={() => setAsking(true)}
          >
            <IconTrash />
          </Button>
        )}
      </div>
    </article>
  )
}

export function Tracker({
  items,
  listedIds,
  pitches,
  prep,
  onSave,
  onRemove,
}: {
  items: TrackerItem[]
  listedIds: Set<string>
  /** Tracker row to pitch. Null when they cannot use the pitch builder. */
  pitches: Map<string, string> | null
  prep: boolean
  onSave: Save
  onRemove: (id: string) => void
}) {
  if (items.length === 0)
    return (
      <EmptyState
        title='Nothing saved yet'
        text='Tap the bookmark on any job or platform. It will show up here so you can track it.'
      />
    )
  const due = items.filter((t) => isDue(t))
  const next = items
    .filter((t) => !isDue(t) && t.follow_up_on && t.status !== 'replied')
    .map((t) => t.follow_up_on as string)
    .sort()
    .find(Boolean)
  const sorted = [...due, ...items.filter((t) => !isDue(t))]
  return (
    <div className='flex flex-col gap-4'>
      <p className='text-sm text-muted-foreground'>
        {due.length > 0
          ? `${due.length} to follow up today.`
          : next
            ? `Nothing to follow up today. Next is ${fmtDate(next)}.`
            : 'Nothing to follow up today.'}
      </p>
      <div className='grid gap-4 lg:grid-cols-2'>
        {sorted.map((t) => (
          <TrackerCard
            key={t.id}
            item={t}
            listed={!!t.entry_id && listedIds.has(t.entry_id)}
            pitch={pitches && (pitches.get(t.id) ?? '')}
            prep={prep}
            onSave={onSave}
            onRemove={() => onRemove(t.id)}
          />
        ))}
      </div>
    </div>
  )
}
