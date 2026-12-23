import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeading, Panel } from '@/components/mt'

const field = 'h-12 rounded-2xl bg-white px-4 text-base'

function initials(text: string) {
  const parts = text.split(/[\s@.]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'M'
}

export function Bank() {
  const { id: userId, email } = useCurrentUser()
  const [loading, setLoading] = useState(true)
  const [savingName, setSavingName] = useState(false)
  const [savingBank, setSavingBank] = useState(false)
  const [fullName, setFullName] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [saved, setSaved] = useState({
    name: '',
    bank: '',
    number: '',
    acct: '',
  })
  const [code, setCode] = useState('')
  const [rate, setRate] = useState<number | null>(null)

  useEffect(() => {
    async function load() {
      if (!userId) return
      const { data } = await supabase
        .from('influencers')
        .select(
          'id, full_name, bank_name, account_number, account_name, ref_code, commission_rate'
        )
        .eq('user_id', userId)
        .single()
      if (data) {
        setFullName(data.full_name || '')
        setBankName(data.bank_name || '')
        setAccountNumber(data.account_number || '')
        setAccountName(data.account_name || '')
        setSaved({
          name: data.full_name || '',
          bank: data.bank_name || '',
          number: data.account_number || '',
          acct: data.account_name || '',
        })
        setRate(data.commission_rate ?? null)
        const { data: active } = await supabase
          .from('referral_links')
          .select('ref_code')
          .eq('influencer_id', data.id)
          .eq('is_active', true)
          .limit(1)
          .maybeSingle()
        setCode(active?.ref_code || data.ref_code || '')
      }
      setLoading(false)
    }
    load()
  }, [userId])

  async function saveName(e: React.FormEvent) {
    e.preventDefault()
    if (!userId || fullName.trim().length < 2) return
    setSavingName(true)
    const { error } = await supabase
      .from('influencers')
      .update({ full_name: fullName.trim() })
      .eq('user_id', userId)
    setSavingName(false)
    if (error) toast.error("We couldn't save your name. Please try again.")
    else {
      toast.success('Name saved')
      setSaved((v) => ({ ...v, name: fullName.trim() }))
    }
  }

  async function saveBank(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) return
    if (!/^\d{10}$/.test(accountNumber.trim())) {
      toast.error('Account number should be 10 digits.')
      return
    }
    setSavingBank(true)
    const { error } = await supabase
      .from('influencers')
      .update({
        bank_name: bankName.trim(),
        account_number: accountNumber.trim(),
        account_name: accountName.trim(),
      })
      .eq('user_id', userId)
    setSavingBank(false)
    if (error)
      toast.error("We couldn't save your bank details. Please try again.")
    else {
      toast.success('Bank details saved')
      setSaved((v) => ({
        ...v,
        bank: bankName.trim(),
        number: accountNumber.trim(),
        acct: accountName.trim(),
      }))
    }
  }

  const bankReady = Boolean(saved.bank && saved.number && saved.acct)

  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <PageHeading
          title='Profile and bank'
          subtitle='Your name and where we send your payouts.'
        />
        {loading ? (
          <Skeleton className='h-72 w-full rounded-3xl' />
        ) : (
          <div className='grid gap-5 lg:grid-cols-5'>
            <section className='flex min-w-0 flex-col gap-5 rounded-3xl bg-muted p-5 md:p-7 lg:col-span-2'>
              <div className='flex items-center gap-4'>
                <span className='flex size-16 flex-none items-center justify-center rounded-full bg-cream text-xl font-extrabold text-[#6b4e1f]'>
                  {initials(saved.name || email || '')}
                </span>
                <div className='min-w-0'>
                  <p className='truncate text-xl font-extrabold tracking-tight'>
                    {saved.name || 'Your name'}
                  </p>
                  <p className='truncate text-sm text-muted-foreground'>
                    {email}
                  </p>
                </div>
              </div>
              {(code || rate !== null) && (
                <div className='flex flex-wrap gap-2'>
                  {code && (
                    <span className='rounded-full bg-white px-3 py-1.5 text-xs font-semibold'>
                      Code {code}
                    </span>
                  )}
                  {rate !== null && (
                    <span className='rounded-full bg-white px-3 py-1.5 text-xs font-semibold'>
                      {rate}% commission
                    </span>
                  )}
                </div>
              )}
              <div className='h-px bg-border' />
              <form onSubmit={saveName} className='flex flex-col gap-4'>
                <div className='flex flex-col gap-2'>
                  <Label htmlFor='full-name'>Full name</Label>
                  <Input
                    id='full-name'
                    className={field}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete='name'
                  />
                </div>
                <div className='flex flex-col gap-2'>
                  <Label htmlFor='email'>Email</Label>
                  <Input
                    id='email'
                    className={field + ' bg-white/60'}
                    value={email}
                    readOnly
                  />
                  <p className='text-xs text-muted-foreground'>
                    To change your email, contact the MTL team.
                  </p>
                </div>
                <button
                  type='submit'
                  disabled={savingName}
                  className='self-start text-sm font-bold text-gold underline-offset-4 hover:underline disabled:opacity-50'
                >
                  {savingName ? 'Saving…' : 'Save name'}
                </button>
              </form>
            </section>
            <div className='flex min-w-0 flex-col gap-5 lg:col-span-3'>
              <section className='flex flex-col gap-4 rounded-3xl bg-cream p-5 md:p-7'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <span className='text-sm font-medium text-[#6b4e1f]'>
                    Payouts go to
                  </span>
                  {bankReady ? (
                    <span className='rounded-full bg-mint px-3 py-1 text-xs font-semibold text-[#1f6b3a]'>
                      Ready for payouts
                    </span>
                  ) : (
                    <span className='rounded-full bg-peach px-3 py-1 text-xs font-semibold text-[#7a4510]'>
                      Add your bank details
                    </span>
                  )}
                </div>
                {bankReady ? (
                  <>
                    <p className='text-3xl font-extrabold tracking-[0.12em] md:text-4xl'>
                      •••• {saved.number.slice(-4)}
                    </p>
                    <div className='my-1 h-px bg-[#e8d9ae]' />
                    <div className='flex flex-wrap justify-between gap-3 text-sm'>
                      <span>
                        <span className='block text-[#4a5060]'>
                          Account name
                        </span>
                        <b>{saved.acct}</b>
                      </span>
                      <span className='text-right'>
                        <span className='block text-[#4a5060]'>Bank</span>
                        <b>{saved.bank}</b>
                      </span>
                    </div>
                  </>
                ) : (
                  <p className='text-sm text-[#4a5060]'>
                    Fill in your bank details below so you can request a payout.
                  </p>
                )}
              </section>
              <Panel title={bankReady ? 'Change bank details' : 'Bank details'}>
                <form onSubmit={saveBank} className='grid gap-4 sm:grid-cols-2'>
                  <div className='flex flex-col gap-2'>
                    <Label htmlFor='bank-name'>Bank</Label>
                    <Input
                      id='bank-name'
                      className={field}
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder='e.g. GTBank'
                      required
                    />
                  </div>
                  <div className='flex flex-col gap-2'>
                    <Label htmlFor='account-number'>Account number</Label>
                    <Input
                      id='account-number'
                      className={field}
                      value={accountNumber}
                      onChange={(e) =>
                        setAccountNumber(
                          e.target.value.replace(/\D/g, '').slice(0, 10)
                        )
                      }
                      inputMode='numeric'
                      placeholder='10 digits'
                      required
                    />
                  </div>
                  <div className='flex flex-col gap-2 sm:col-span-2'>
                    <Label htmlFor='account-name'>Account name</Label>
                    <Input
                      id='account-name'
                      className={field}
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type='submit'
                    disabled={savingBank}
                    className='min-h-11 justify-self-start rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50 sm:col-span-2'
                  >
                    {savingBank ? 'Saving…' : 'Save bank details'}
                  </button>
                </form>
              </Panel>
            </div>
          </div>
        )}
      </Main>
    </>
  )
}
