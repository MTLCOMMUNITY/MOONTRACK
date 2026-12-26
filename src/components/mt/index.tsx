import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

/** Shared building blocks for the MoonTechLife look (white page, soft pastels, thin grey strokes). */

export const naira = (n: number) =>
  '₦' + Math.round(n || 0).toLocaleString('en-NG')

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function PageHeading({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className='flex flex-wrap items-end justify-between gap-4'>
      <div className='flex flex-col gap-2'>
        <h1 className='text-3xl font-extrabold tracking-tight md:text-4xl'>
          {title}
        </h1>
        {subtitle && (
          <p className='text-base text-muted-foreground'>{subtitle}</p>
        )}
      </div>
      {children}
    </header>
  )
}

const tones = {
  grey: { bg: 'bg-muted', label: 'text-[#4a5060]' },
  cream: { bg: 'bg-cream', label: 'text-[#6b4e1f]' },
  sky: { bg: 'bg-sky', label: 'text-[#2b3f80]' },
  peach: { bg: 'bg-peach', label: 'text-[#7a4510]' },
  mint: { bg: 'bg-mint', label: 'text-[#1f6b3a]' },
  lavender: { bg: 'bg-lavender', label: 'text-[#4b2e83]' },
} as const

export function StatTile({
  tone = 'grey',
  label,
  value,
  note,
  loading,
}: {
  tone?: keyof typeof tones
  label: string
  value: ReactNode
  note?: ReactNode
  loading?: boolean
}) {
  const t = tones[tone]
  return (
    <div className={cn('flex flex-col gap-1 rounded-2xl p-4 md:p-5', t.bg)}>
      <span className={cn('text-sm font-medium', t.label)}>{label}</span>
      {loading ? (
        <Skeleton className='h-9 w-24 bg-white/60' />
      ) : (
        <span className='text-2xl font-extrabold tracking-tight md:text-3xl'>
          {value}
        </span>
      )}
      {note && <span className='text-xs text-[#4a5060]'>{note}</span>}
    </div>
  )
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-4 rounded-3xl border bg-white p-5 md:p-7',
        className
      )}
    >
      {(title || action) && (
        <div className='flex flex-wrap items-baseline justify-between gap-2'>
          {title && <h2 className='text-lg font-bold'>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const pills = {
  green: 'bg-mint text-[#1f6b3a]',
  peach: 'bg-peach text-[#7a4510]',
  grey: 'bg-muted text-[#4a5060]',
  red: 'bg-[#fde8e8] text-[#9b1c1c]',
  sky: 'bg-sky text-[#2b3f80]',
  cream: 'bg-cream text-[#6b4e1f]',
  lavender: 'bg-lavender text-[#4b2e83]',
} as const

export function Pill({
  tone,
  children,
}: {
  tone: keyof typeof pills
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        pills[tone]
      )}
    >
      {children}
    </span>
  )
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className='flex flex-col items-center gap-1 py-12 text-center'>
      <p className='text-sm font-semibold'>{title}</p>
      {text && <p className='max-w-sm text-sm text-muted-foreground'>{text}</p>}
    </div>
  )
}

/** Simple, readable table: header row in small grey text, thin grey row lines, scrolls sideways on phones. */
export function DataTable({
  head,
  children,
}: {
  head: { label: string; align?: 'right' }[]
  children: ReactNode
}) {
  return (
    <div className='-mx-5 overflow-x-auto md:-mx-7'>
      <table className='w-full min-w-[560px] border-collapse text-sm'>
        <thead>
          <tr className='border-b'>
            {head.map((h) => (
              <th
                key={h.label}
                scope='col'
                className={cn(
                  'px-5 py-3 text-xs font-semibold text-muted-foreground first:md:pl-7 last:md:pr-7',
                  h.align === 'right' ? 'text-right' : 'text-left'
                )}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className='[&_td]:px-5 [&_td]:py-3.5 [&_td:first-child]:md:pl-7 [&_td:last-child]:md:pr-7 [&_tr]:border-b [&_tr:last-child]:border-0'>
          {children}
        </tbody>
      </table>
    </div>
  )
}
