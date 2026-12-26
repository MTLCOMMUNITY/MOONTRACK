import { useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { IMPORT_COLUMNS, type ImportRow, parseImport } from '@/lib/zth-import'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Result = {
  name: string | null
  result: 'added' | 'updated' | 'skipped'
  status?: string
  why?: string | null
}

export function ImportDialog({
  onClose,
  onDone,
}: {
  onClose: () => void
  onDone: () => Promise<unknown>
}) {
  const [rows, setRows] = useState<ImportRow[] | null>(null)
  const [results, setResults] = useState<Result[] | null>(null)
  const [busy, setBusy] = useState(false)
  const approved = rows?.filter((r) => r.approved).length ?? 0

  async function read(file?: File) {
    setRows(null)
    if (!file) return
    try {
      const parsed = parseImport(await file.text())
      if (parsed.length === 0) throw new Error('The file has no entries')
      if (parsed.length > 500)
        throw new Error('Import up to 500 entries at a time')
      setRows(parsed)
    } catch (e) {
      toast.error(`Could not read this file. ${(e as Error).message}`)
    }
  }

  async function run() {
    setBusy(true)
    const { data, error } = await supabase.rpc('zth_admin_import', {
      p_rows: rows,
    })
    setBusy(false)
    if (error) {
      toast.error(error.message)
      return
    }
    setResults(data as Result[])
    await onDone()
  }

  function template() {
    const url = URL.createObjectURL(
      new Blob([IMPORT_COLUMNS.join(',') + '\n'], { type: 'text/csv' })
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'zero-to-hired-template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const problems = results?.filter((r) => r.why) ?? []
  const count = (f: (r: Result) => boolean) => results?.filter(f).length ?? 0

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='max-h-[90svh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Import entries</DialogTitle>
          <DialogDescription>
            Only rows marked approved come in. A row that fails a rule is held,
            not published.
          </DialogDescription>
        </DialogHeader>
        {results ? (
          <div className='flex flex-col gap-3 text-sm'>
            <p className='font-semibold'>
              {count((r) => r.result === 'added')} added,{' '}
              {count((r) => r.result === 'updated')} updated,{' '}
              {count((r) => r.result === 'skipped')} skipped.{' '}
              {count((r) => r.status === 'waiting')} waiting for the link check.
            </p>
            {problems.length > 0 && (
              <ul className='flex flex-col divide-y rounded-2xl border px-4'>
                {problems.map((r, i) => (
                  <li key={i} className='py-2.5'>
                    <span className='font-semibold'>{r.name || 'No name'}</span>{' '}
                    <span className='text-muted-foreground'>
                      {r.status ?? r.result}: {r.why}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className='flex flex-col gap-3'>
            <Label htmlFor='z-file'>CSV or JSON file</Label>
            <Input
              id='z-file'
              type='file'
              accept='.csv,.json,text/csv,application/json'
              onChange={(e) => read(e.target.files?.[0])}
            />
            <button
              type='button'
              onClick={template}
              className='min-h-10 w-fit text-sm font-semibold text-gold underline underline-offset-4'
            >
              Download the empty template
            </button>
            {rows && (
              <p className='rounded-2xl bg-muted px-4 py-3 text-sm'>
                {rows.length} rows. {approved} approved,{' '}
                {rows.length - approved} will be skipped.
              </p>
            )}
          </div>
        )}
        <DialogFooter>
          {results ? (
            <Button size='lg' onClick={onClose}>
              Done
            </Button>
          ) : (
            <Button size='lg' disabled={!approved || busy} onClick={run}>
              {busy ? 'Importing…' : `Import ${approved || ''} approved`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
