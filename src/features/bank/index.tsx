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

export function Bank() {
  const { id: userId, email } = useCurrentUser()
  const [loading, setLoading] = useState(true)
  const [savingName, setSavingName] = useState(false)
  const [savingBank, setSavingBank] = useState(false)
  const [fullName, setFullName] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')

  useEffect(() => {
    async function load() {
      if (!userId) return
      const { data } = await supabase
        .from('influencers')
        .select('full_name, bank_name, account_number, account_name')
        .eq('user_id', userId)
        .single()
      if (data) {
        setFullName(data.full_name || '')
        setBankName(data.bank_name || '')
        setAccountNumber(data.account_number || '')
        setAccountName(data.account_name || '')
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
    else toast.success('Name saved')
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
    else toast.success('Bank details saved')
  }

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
          <div className='grid gap-5 lg:grid-cols-2'>
            <Panel title='Your details'>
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
                    className={field + ' bg-muted'}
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
                  className='min-h-11 self-start rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50'
                >
                  {savingName ? 'Saving…' : 'Save name'}
                </button>
              </form>
            </Panel>
            <Panel title='Bank details'>
              <form onSubmit={saveBank} className='flex flex-col gap-4'>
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
                <div className='flex flex-col gap-2'>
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
                  className='min-h-11 self-start rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-50'
                >
                  {savingBank ? 'Saving…' : 'Save bank details'}
                </button>
              </form>
            </Panel>
          </div>
        )}
      </Main>
    </>
  )
}
