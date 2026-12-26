import { useState } from 'react'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import { toast } from 'sonner'
import { checkText, wordCount } from '@/lib/pitch/checks'
import { type Kind, type Me, type Pitch, type Texts } from '@/lib/pitch/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Field, Notes } from '@/features/cv/fields'

const TABS: { id: Kind; tab: string; title: string; hint: string }[] = [
  {
    id: 'application',
    tab: 'Application',
    title: 'Application pitch',
    hint: 'For the box that asks why you are applying, or a short cover note.',
  },
  {
    id: 'dm',
    tab: 'DM',
    title: 'DM pitch',
    hint: 'For LinkedIn, Instagram or WhatsApp. Under five lines.',
  },
  {
    id: 'email',
    tab: 'Email',
    title: 'Email pitch',
    hint: 'Copy the subject first, then the message.',
  },
  {
    id: 'followup',
    tab: 'Follow up',
    title: 'Follow up pitch',
    hint: 'Send it once, 3 days after your first message. If they do not reply, move on to the next one.',
  },
  {
    id: 'intro',
    tab: 'Interview',
    title: 'Tell me about yourself',
    hint: 'Points to say in your own voice. Practise out loud, do not read it.',
  },
]

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast('Press and hold the text to copy it.')
    }
  }
  return (
    <Button
      size='lg'
      className='h-12 w-full rounded-2xl font-bold sm:w-fit sm:px-8'
      onClick={copy}
    >
      {copied ? <IconCheck /> : <IconCopy />}
      <span aria-live='polite'>{copied ? 'Copied' : label}</span>
    </Button>
  )
}

/** The finished messages. They can change any word, and it saves as they type. */
export function PitchResult({
  pitch,
  texts,
  me,
  start,
  onChange,
}: {
  pitch: Pitch
  texts: Texts
  me: Me
  start: Kind
  onChange: (t: Texts) => void
}) {
  const [on, setOn] = useState<Kind>(start)
  const tab = TABS.find((t) => t.id === on)
  if (!tab) return null
  const text = Object.entries(texts).find(([k]) => k === on)?.[1] ?? ''
  const warn = checkText(on, texts, pitch, me)
  return (
    <section className='flex max-w-3xl flex-col gap-4'>
      <div
        role='group'
        aria-label='Kind of message'
        className='flex flex-wrap gap-2'
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type='button'
            aria-pressed={on === t.id}
            onClick={() => setOn(t.id)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-gold',
              on === t.id ? 'border-gold bg-cream' : 'bg-white hover:bg-muted'
            )}
          >
            {t.tab}
          </button>
        ))}
      </div>
      <div className='flex flex-col gap-4 rounded-3xl border bg-white p-4 sm:p-6'>
        <div>
          <h2 className='text-lg font-bold'>{tab.title}</h2>
          <p className='text-sm leading-relaxed text-muted-foreground'>
            {tab.hint}
          </p>
        </div>
        {on === 'email' && (
          <>
            <Field
              label='Subject'
              maxLength={150}
              value={texts.subject}
              onChange={(subject) => onChange({ ...texts, subject })}
            />
            <CopyButton
              key='subject'
              text={texts.subject}
              label='Copy subject'
            />
          </>
        )}
        <Field
          key={on}
          label={on === 'intro' ? 'Your points' : 'Your message'}
          example={`${wordCount(text)} words. You can change anything here.`}
          rows={on === 'dm' ? 8 : 14}
          maxLength={4000}
          value={text}
          onChange={(v) => onChange({ ...texts, [on]: v })}
        />
        <Notes notes={warn.map((t) => ({ level: 'tip', text: t }))} />
        <CopyButton
          key={`copy-${on}`}
          text={text}
          label={on === 'intro' ? 'Copy points' : 'Copy message'}
        />
      </div>
    </section>
  )
}
