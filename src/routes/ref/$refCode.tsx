import { useEffect, useState, useRef } from 'react'
import { createFileRoute, useParams } from '@tanstack/react-router'
import { IconMoon, IconLoader2 } from '@tabler/icons-react'
import { normalizeReferralCode } from '@/lib/referral-code'
import { supabase } from '@/lib/supabase'
import { useReferral } from '@/hooks/useReferral'

export const Route = createFileRoute('/ref/$refCode')({
  component: ReferralTracker,
})

function ReferralTracker() {
  const { refCode } = useParams({ from: '/ref/$refCode' })
  const normalizedRefCode = normalizeReferralCode(refCode)
  const { saveRefCode } = useReferral()
  const [error, setError] = useState(false)
  const hasTracked = useRef(false)

  useEffect(() => {
    async function init() {
      if (hasTracked.current) return
      hasTracked.current = true

      // The click is counted by the scholarship page itself (it reports it to MoonTrack), so it is not counted here too.

      // Renamed codes keep working: an old code maps to its new one.
      const { data: alias } = await supabase
        .from('referral_code_aliases')
        .select('ref_code')
        .eq('old_code', normalizedRefCode)
        .maybeSingle()
      const code = alias?.ref_code ?? normalizedRefCode

      // Validate ref code
      const { data: link } = await supabase
        .from('referral_links')
        .select('id')
        .eq('ref_code', code)
        .eq('is_active', true)
        .single()

      if (link) {
        saveRefCode(code)
        // Old /ref/CODE links now lead to the 100 Days Tech Challenge scholarship page with the code attached.
        window.location.href = `https://www.moontechlife.com/scholarship?ref=${encodeURIComponent(code)}`
      } else {
        setError(true)
      }
    }
    init()
  }, [normalizedRefCode, saveRefCode])

  if (error) {
    return (
      <div className='flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center'>
        <IconMoon className='mb-4 size-10 text-muted-foreground' />
        <h1 className='text-xl font-bold'>Link Not Found</h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          This referral link is invalid or no longer active.
        </p>
      </div>
    )
  }

  return (
    <div className='flex min-h-screen flex-col items-center justify-center gap-4 bg-background'>
      <IconLoader2 className='size-10 animate-spin text-gold' />
      <p className='text-sm text-muted-foreground'>
        Applying your invite code...
      </p>
    </div>
  )
}
