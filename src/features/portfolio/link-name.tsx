import { useEffect, useId, useState } from 'react'
import { slugFor } from '@/lib/portfolio/types'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'

export type NameState =
  | 'checking'
  | 'free'
  | 'yours'
  | 'taken'
  | 'reserved'
  | 'bad'
  | 'unknown'

/** Asks the database whether a link name is free, a moment after they stop typing. */
export function useNameState(name: string): {
  state: NameState
  idea: string | null
} {
  const [answer, setAnswer] = useState<{
    name: string
    state: NameState
    idea: string | null
  } | null>(null)
  const short = name.length < 3
  useEffect(() => {
    if (short) return
    let gone = false
    const timer = window.setTimeout(async () => {
      const { data, error } = await supabase.rpc('zth_pf_slug_check', {
        p_slug: name,
      })
      if (gone) return
      const d = data as { state: NameState; idea: string | null } | null
      setAnswer({
        name,
        state: error || !d ? 'unknown' : d.state,
        idea: d?.idea ?? null,
      })
    }, 350)
    return () => {
      gone = true
      window.clearTimeout(timer)
    }
  }, [name, short])
  if (short) return { state: 'bad', idea: null }
  return answer?.name === name ? answer : { state: 'checking', idea: null }
}

export const canUse = (s: NameState) =>
  s === 'free' || s === 'yours' || s === 'unknown'

/** The end of their link, with a clear answer about whether they can have it. */
export function LinkName({
  value,
  onChange,
  state,
  idea,
}: {
  value: string
  onChange: (v: string) => void
  state: NameState
  idea: string | null
}) {
  const id = useId()
  const text = {
    checking: 'Checking…',
    free: 'This link is free.',
    yours: 'This is your link now.',
    taken: 'Someone already uses this name.',
    reserved: 'This name cannot be used. Please try another one.',
    bad: 'Use at least 3 small letters or numbers.',
    unknown: 'We could not check this name. You can still try it.',
  }[state]
  const wrong = state === 'taken' || state === 'reserved' || state === 'bad'
  return (
    <div className='flex flex-col gap-1.5'>
      <label htmlFor={id} className='text-sm font-semibold'>
        Your link name
      </label>
      <p className='text-sm [overflow-wrap:anywhere] text-[#4a5060]'>
        {window.location.host}/p/<b className='text-foreground'>{value}</b>
      </p>
      <Input
        id={id}
        value={value}
        maxLength={30}
        autoCapitalize='none'
        autoComplete='off'
        spellCheck={false}
        aria-describedby={`${id}-state`}
        aria-invalid={wrong || undefined}
        onChange={(e) => onChange(slugFor(e.target.value))}
        className='h-12 rounded-2xl bg-white px-4 text-base font-medium'
      />
      <p
        id={`${id}-state`}
        aria-live='polite'
        className={cn(
          'min-h-5 text-sm',
          wrong
            ? 'text-[#9b1c1c]'
            : state === 'free'
              ? 'font-semibold text-[#1d6b3f]'
              : 'text-[#4a5060]'
        )}
      >
        {text}
        {idea && (
          <button
            type='button'
            onClick={() => onChange(idea)}
            className='ml-2 min-h-8 font-semibold text-foreground underline underline-offset-4'
          >
            Use {idea}
          </button>
        )}
      </p>
    </div>
  )
}
