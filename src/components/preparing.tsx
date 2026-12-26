import { IconLoader2 } from '@tabler/icons-react'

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
