import { useEffect, useId, useRef, useState } from 'react'
import { IconLoader2, IconPhoto, IconTrash } from '@tabler/icons-react'
import { pictureUrl, shrink, upload } from '@/lib/portfolio/pictures'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

/** Pick a picture from the phone or computer. It is made small, then uploaded straight away. */
export function PictureField({
  label,
  hint,
  use,
  value,
  folder,
  onChange,
  beforeUpload,
}: {
  label: string
  hint: string
  use: 'project' | 'photo'
  value: string
  folder: string
  onChange: (path: string) => void
  beforeUpload: () => Promise<unknown>
}) {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const round = use === 'photo'
  // They can keep typing while a picture uploads, so finish with the newest version of the form.
  const done = useRef(onChange)
  useEffect(() => {
    done.current = onChange
  })

  async function pick(file?: File) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const { blob, tall } = await shrink(file, use)
      // Clears old pictures first when the folder is full, then tries once more.
      const path = await upload(folder, blob, tall).catch(async () => {
        await beforeUpload()
        return upload(folder, blob, tall)
      })
      done.current(path)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='flex flex-col gap-1.5'>
      <span className='text-sm font-semibold'>
        {label}{' '}
        <span className='font-normal text-muted-foreground'>(optional)</span>
      </span>
      <div
        className={cn(
          'flex gap-3',
          round ? 'items-center' : 'flex-col items-start'
        )}
      >
        {(value || busy) && (
          <div
            className={cn(
              'relative flex shrink-0 items-center justify-center overflow-hidden bg-[#f8efd9]',
              round
                ? 'size-20 rounded-full'
                : 'aspect-[16/10] w-full max-w-sm rounded-2xl'
            )}
          >
            {value && !busy && (
              <img
                src={pictureUrl(value)}
                alt=''
                className={cn(
                  'size-full',
                  round ? 'object-cover' : 'object-contain'
                )}
              />
            )}
            {busy && (
              <IconLoader2
                size={26}
                className='animate-spin text-gold'
                aria-hidden
              />
            )}
          </div>
        )}
        <div className='flex flex-wrap items-center gap-2'>
          <input
            id={id}
            type='file'
            accept='image/*'
            className='peer sr-only'
            disabled={busy}
            aria-describedby={`${id}-hint`}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              pick(file)
            }}
          />
          <label
            htmlFor={id}
            className='flex h-11 cursor-pointer items-center gap-2 rounded-full border border-input bg-white px-5 text-sm font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-gold peer-disabled:opacity-60 hover:bg-muted'
          >
            <IconPhoto size={18} />
            <span aria-live='polite'>
              {busy
                ? 'Adding your picture…'
                : value
                  ? `Change ${round ? 'photo' : 'picture'}`
                  : `Add a ${round ? 'photo' : 'picture'}`}
            </span>
          </label>
          {value && !busy && (
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='size-11 text-muted-foreground'
              aria-label={`Remove ${round ? 'photo' : 'picture'}`}
              onClick={() => onChange('')}
            >
              <IconTrash />
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p role='alert' className='text-sm text-[#9b1c1c]'>
          {error}
        </p>
      )}
      <p
        id={`${id}-hint`}
        className='text-xs leading-relaxed text-muted-foreground'
      >
        {hint}
      </p>
    </div>
  )
}
