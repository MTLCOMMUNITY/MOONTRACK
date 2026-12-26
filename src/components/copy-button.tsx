import { useState } from 'react'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

/** Copies text and says so. On old phones it tells them how to copy it by hand. */
export function CopyButton({
  text,
  label,
  quiet,
}: {
  text: string
  label: string
  quiet?: boolean
}) {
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
      variant={quiet ? 'outline' : 'default'}
      className='h-12 w-full rounded-2xl font-bold sm:w-fit sm:px-8'
      onClick={copy}
    >
      {copied ? <IconCheck /> : <IconCopy />}
      <span aria-live='polite'>{copied ? 'Copied' : label}</span>
    </Button>
  )
}
