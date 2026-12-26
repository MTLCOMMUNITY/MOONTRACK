import { type ReactNode, useId, useState } from 'react'
import {
  IconAlertCircle,
  IconArrowUp,
  IconLoader2,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'
import { type Note } from '@/lib/cv/checks'
import { linkProblem, tidyLink } from '@/lib/cv/text'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const box = 'rounded-2xl bg-white text-base md:text-sm'

/** One question, the box to answer it, and a real example underneath. */
export function Field({
  label,
  example,
  value,
  onChange,
  optional,
  rows,
  error,
  onLeave,
  ...input
}: {
  label: string
  example?: ReactNode
  value: string
  onChange: (v: string) => void
  optional?: boolean
  rows?: number
  /** Shown in red right under the box. */
  error?: string | null
  onLeave?: () => void
} & Pick<
  React.ComponentProps<'input'>,
  'type' | 'inputMode' | 'autoComplete' | 'maxLength' | 'autoCapitalize'
>) {
  const id = useId()
  const shared = {
    id,
    value,
    'aria-describedby':
      [error && `${id}-error`, example && `${id}-eg`]
        .filter(Boolean)
        .join(' ') || undefined,
    'aria-invalid': error ? true : undefined,
    onBlur: onLeave,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
  }
  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      <Label htmlFor={id} className='text-sm font-semibold'>
        {label}
        {optional && (
          <span className='font-normal text-muted-foreground'>(optional)</span>
        )}
      </Label>
      {rows ? (
        <Textarea
          {...shared}
          rows={rows}
          maxLength={input.maxLength}
          className={cn(box, 'px-4 py-3 leading-relaxed')}
        />
      ) : (
        <Input {...shared} {...input} className={cn(box, 'h-12 px-4')} />
      )}
      {error && (
        <p
          id={`${id}-error`}
          role='alert'
          className='flex gap-1.5 text-sm leading-relaxed text-[#9b1c1c]'
        >
          <IconAlertCircle size={18} className='mt-0.5 shrink-0' />
          {error}
        </p>
      )}
      {example && (
        <p
          id={`${id}-eg`}
          className='text-xs leading-relaxed [overflow-wrap:anywhere] text-muted-foreground'
        >
          {example}
        </p>
      )}
    </div>
  )
}

/** A web link. Fills in https:// by itself, and says clearly when a link is wrong. */
export function LinkField({
  value,
  onChange,
  ...rest
}: {
  label: string
  example: string
  value: string
  onChange: (v: string) => void
}) {
  // Wait until they finish typing before calling it wrong.
  const [left, setLeft] = useState(value !== '')
  return (
    <Field
      {...rest}
      // Plain text on purpose: the browser's own link box rejects "behance.net/ada" silently.
      type='text'
      inputMode='url'
      autoComplete='off'
      autoCapitalize='none'
      maxLength={300}
      value={value}
      error={left ? linkProblem(value) : null}
      onChange={onChange}
      onLeave={() => {
        setLeft(true)
        const tidy = tidyLink(value)
        if (tidy !== value) onChange(tidy)
      }}
    />
  )
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** Month and year, as two simple lists that work the same on every phone. */
export function MonthPick({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}) {
  const id = useId()
  const [year = '', month = ''] = value.split('-')
  const now = new Date().getFullYear()
  const set = (y: string, m: string) => onChange(y || m ? `${y}-${m}` : '')
  const cls =
    'h-12 w-full min-w-0 rounded-2xl border border-input bg-white px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-50 md:text-sm'
  return (
    <fieldset className='flex min-w-0 flex-col gap-1.5' disabled={disabled}>
      <legend className='mb-1.5 text-sm font-semibold'>{label}</legend>
      <div className='grid grid-cols-2 gap-2'>
        <select
          id={`${id}-m`}
          aria-label={`${label}, month`}
          className={cls}
          value={month}
          onChange={(e) => set(year, e.target.value)}
        >
          <option value=''>Month</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1).padStart(2, '0')}>
              {m}
            </option>
          ))}
        </select>
        <select
          id={`${id}-y`}
          aria-label={`${label}, year`}
          className={cls}
          value={year}
          onChange={(e) => set(e.target.value, month)}
        >
          <option value=''>Year</option>
          {Array.from({ length: 40 }, (_, i) => String(now - i)).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
    </fieldset>
  )
}

/** Says what is happening while something loads, instead of an empty box. */
export function Preparing({ text }: { text: string }) {
  return (
    <div
      role='status'
      className='flex h-80 w-full flex-col items-center justify-center gap-3 rounded-3xl bg-muted/60 text-center'
    >
      <IconLoader2 size={28} className='animate-spin text-gold' />
      <p className='text-base font-bold'>{text}</p>
    </div>
  )
}

/** Advice about what they typed. Red stops the download, gold does not. */
export function Notes({ notes }: { notes: Pick<Note, 'level' | 'text'>[] }) {
  if (!notes.length) return null
  return (
    <ul className='flex flex-col gap-2' aria-live='polite'>
      {notes.map((n) => (
        <li
          key={n.text}
          className={cn(
            'flex gap-2 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
            n.level === 'fix'
              ? 'bg-[#fde8e8] text-[#9b1c1c]'
              : 'bg-cream text-[#6b4e1f]'
          )}
        >
          <IconAlertCircle size={18} className='mt-0.5 shrink-0' />
          <span className='min-w-0'>{n.text}</span>
        </li>
      ))}
    </ul>
  )
}

/** A list of the same small form, such as projects or jobs. */
export function Rows<T extends { id: string }>({
  items,
  onChange,
  blank,
  max,
  noun,
  addLabel,
  title,
  notes,
  canMove,
  children,
}: {
  items: T[]
  onChange: (items: T[]) => void
  blank: () => T
  max: number
  noun: string
  addLabel: string
  title: (item: T) => string
  notes: Pick<Note, 'level' | 'text' | 'row' | 'inline'>[]
  /** Shows a button that moves a row up, for lists where the order matters. */
  canMove?: boolean
  children: (item: T, set: (patch: Partial<T>) => void) => ReactNode
}) {
  return (
    <div className='flex flex-col gap-4'>
      {items.map((item, i) => (
        <section
          key={item.id}
          aria-label={`${noun} ${i + 1}`}
          className='flex flex-col gap-4 rounded-3xl border bg-white p-4 sm:p-5'
        >
          <div className='flex items-center justify-between gap-2'>
            <h3 className='min-w-0 truncate text-base font-bold'>
              {title(item).trim() || `${noun} ${i + 1}`}
            </h3>
            <div className='-mr-2 flex shrink-0'>
              {canMove && i > 0 && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='size-11 text-muted-foreground'
                  aria-label={`Move ${title(item).trim() || `${noun} ${i + 1}`} up`}
                  onClick={() =>
                    onChange([
                      ...items.slice(0, i - 1),
                      item,
                      ...items.slice(i - 1, i),
                      ...items.slice(i + 1),
                    ])
                  }
                >
                  <IconArrowUp />
                </Button>
              )}
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='size-11 text-muted-foreground'
                aria-label={`Remove ${title(item).trim() || `${noun} ${i + 1}`}`}
                onClick={() => onChange(items.filter((x) => x.id !== item.id))}
              >
                <IconTrash />
              </Button>
            </div>
          </div>
          {children(item, (patch) =>
            onChange(
              items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))
            )
          )}
          <Notes notes={notes.filter((n) => n.row === item.id && !n.inline)} />
        </section>
      ))}
      {items.length < max && (
        <Button
          type='button'
          variant='outline'
          size='lg'
          className='w-full sm:w-fit'
          onClick={() => onChange([...items, blank()])}
        >
          <IconPlus /> {addLabel}
        </Button>
      )}
    </div>
  )
}
