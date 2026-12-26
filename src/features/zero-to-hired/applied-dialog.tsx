import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { takeApply } from './pending-apply'

/** Asks "Did you apply?" when they come back from a company's page. */
export function AppliedDialog({
  onYes,
}: {
  onYes: (entryId: string) => Promise<void>
}) {
  const [entry, setEntry] = useState(takeApply)

  const place = entry?.kind === 'place'

  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== 'visible') return
      const pending = takeApply()
      if (pending) setEntry(pending)
    }
    document.addEventListener('visibilitychange', back)
    window.addEventListener('focus', back)
    return () => {
      document.removeEventListener('visibilitychange', back)
      window.removeEventListener('focus', back)
    }
  }, [])

  return (
    <Dialog open={!!entry} onOpenChange={(o) => !o && setEntry(null)}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader>
          <DialogTitle>
            {place ? 'Did you sign up?' : 'Did you apply?'}
          </DialogTitle>
          <DialogDescription>{entry?.name}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant='outline' size='lg' onClick={() => setEntry(null)}>
            Not yet
          </Button>
          <Button
            size='lg'
            onClick={() => {
              if (entry) onYes(entry.id)
              setEntry(null)
            }}
          >
            {place ? 'Yes, I signed up' : 'Yes, I applied'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
