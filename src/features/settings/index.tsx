import { useEffect, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { fonts } from '@/config/fonts'
import { AtSign, BadgePercent, Hash, LifeBuoy, Type, User } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { useFont } from '@/context/font-provider'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeading } from '@/components/mt'

const fontNames: Record<(typeof fonts)[number], string> = {
  jakarta: 'Plus Jakarta Sans',
  inter: 'Inter',
  manrope: 'Manrope',
  system: 'Your device font',
}

type Account = {
  name: string
  email: string
  code: string
  rate: number | null
}

function Row({
  icon,
  tone,
  label,
  value,
  action,
}: {
  icon: ReactNode
  tone: string
  label: string
  value: ReactNode
  action?: ReactNode
}) {
  return (
    <div className='flex items-center gap-4 py-4'>
      <span
        className={cn(
          'flex size-11 flex-none items-center justify-center rounded-2xl',
          tone
        )}
      >
        {icon}
      </span>
      <div className='min-w-0 flex-1'>
        <p className='text-sm text-muted-foreground'>{label}</p>
        <p className='truncate text-base font-bold'>{value}</p>
      </div>
      {action}
    </div>
  )
}

export function Settings() {
  const { font, setFont } = useFont()
  const [account, setAccount] = useState<Account | null>(null)

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('influencers')
        .select('id, full_name, email, ref_code, commission_rate')
        .eq('user_id', user.id)
        .maybeSingle()
      let code = data?.ref_code ?? ''
      if (data) {
        const { data: active } = await supabase
          .from('referral_links')
          .select('ref_code')
          .eq('influencer_id', data.id)
          .eq('is_active', true)
          .limit(1)
          .maybeSingle()
        if (active?.ref_code) code = active.ref_code
      }
      setAccount({
        name: data?.full_name || user.user_metadata?.full_name || '',
        email: data?.email || user.email || '',
        code,
        rate: data?.commission_rate ?? null,
      })
    }
    load()
  }, [])

  const edit =
    'text-sm font-bold text-gold underline-offset-4 hover:underline whitespace-nowrap'

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Settings'
          subtitle='Your account, how MoonTrack looks, and where to get help.'
        />
        <div className='grid gap-5 lg:grid-cols-5'>
          <section className='flex min-w-0 flex-col rounded-3xl border bg-white p-5 md:p-7 lg:col-span-3'>
            <h2 className='text-lg font-bold'>Your account</h2>
            {!account ? (
              <Skeleton className='mt-4 h-60 w-full rounded-2xl' />
            ) : (
              <div className='divide-y'>
                <Row
                  icon={<User size={20} className='text-[#6b4e1f]' />}
                  tone='bg-cream'
                  label='Full name'
                  value={account.name || 'Not added yet'}
                  action={
                    <Link to='/bank' className={edit}>
                      Edit
                    </Link>
                  }
                />
                <Row
                  icon={<AtSign size={20} className='text-[#2b3f80]' />}
                  tone='bg-sky'
                  label='Email'
                  value={account.email}
                />
                <Row
                  icon={<Hash size={20} className='text-[#4a5060]' />}
                  tone='bg-muted'
                  label='Referral code'
                  value={account.code || 'Not set up yet'}
                  action={
                    <Link to='/referrals' className={edit}>
                      View link
                    </Link>
                  }
                />
                <Row
                  icon={<BadgePercent size={20} className='text-[#7a4510]' />}
                  tone='bg-peach'
                  label='Commission'
                  value={
                    account.rate !== null
                      ? `${account.rate}% of every payment`
                      : '—'
                  }
                />
              </div>
            )}
            <p className='mt-2 text-xs text-muted-foreground'>
              Your email, code and commission are set by the MTL team. Contact
              them to change any of these.
            </p>
          </section>

          <div className='flex min-w-0 flex-col gap-5 lg:col-span-2'>
            <section className='flex flex-col gap-4 rounded-3xl bg-muted p-5 md:p-7'>
              <div className='flex items-center gap-3'>
                <span className='flex size-11 items-center justify-center rounded-2xl bg-white'>
                  <Type size={20} />
                </span>
                <div>
                  <h2 className='text-lg font-bold'>Text style</h2>
                  <p className='text-sm text-muted-foreground'>
                    Pick the font you find easiest to read.
                  </p>
                </div>
              </div>
              <div className='flex flex-wrap gap-2'>
                {fonts.map((f) => (
                  <button
                    key={f}
                    type='button'
                    onClick={() => setFont(f)}
                    aria-pressed={font === f}
                    className={cn(
                      'min-h-10 rounded-full border px-4 text-sm font-medium transition-colors',
                      `font-${f}`,
                      font === f
                        ? 'border-transparent bg-primary font-bold text-primary-foreground'
                        : 'border-input bg-white hover:bg-white/70'
                    )}
                  >
                    {fontNames[f]}
                  </button>
                ))}
              </div>
            </section>
            <section className='flex flex-col gap-3 rounded-3xl bg-mint p-5 md:p-7'>
              <div className='flex items-center gap-3'>
                <span className='flex size-11 items-center justify-center rounded-2xl bg-white'>
                  <LifeBuoy size={20} className='text-[#1f6b3a]' />
                </span>
                <h2 className='text-lg font-bold'>Need help?</h2>
              </div>
              <p className='text-sm text-[#4a5060]'>
                Questions about your link, earnings or payouts? Message the MTL
                team on WhatsApp or email us.
              </p>
              <a
                href='mailto:team@moontechlife.com'
                className='self-start text-sm font-bold text-[#1f6b3a] underline-offset-4 hover:underline'
              >
                team@moontechlife.com
              </a>
            </section>
          </div>
        </div>
      </Main>
    </>
  )
}
