import { useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { type Entry } from '@/lib/zero-to-hired'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { REPORT_REASONS } from './report-reasons'

export function ReportDialog({
  entry,
  onClose,
  onSend,
}: {
  entry: Entry | null
  onClose: () => void
  onSend: (entry: Entry, reason: string, detail: string) => Promise<void>
}) {
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setReason('')
    setDetail('')
    onClose()
  }

  async function send() {
    if (!entry) return
    setBusy(true)
    try {
      await onSend(entry, reason, detail)
      toast.success('Thank you. The MTL team will check it.')
      close()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!entry} onOpenChange={(o) => !o && close()}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Report a problem</DialogTitle>
          <DialogDescription>{entry?.name}</DialogDescription>
        </DialogHeader>
        <div className='flex flex-col gap-1.5'>
          {REPORT_REASONS.map((r) => (
            <button
              key={r.id}
              type='button'
              aria-pressed={reason === r.id}
              onClick={() => setReason(r.id)}
              className={cn(
                'min-h-11 rounded-2xl border px-4 py-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-gold',
                reason === r.id && 'border-gold bg-cream font-semibold'
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='zth-report'>Anything else? (optional)</Label>
          <Textarea
            id='zth-report'
            rows={2}
            maxLength={1000}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button size='lg' disabled={!reason || busy} onClick={send}>
            {busy ? 'Sending…' : 'Send report'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
