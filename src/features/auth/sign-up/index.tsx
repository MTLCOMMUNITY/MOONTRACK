import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/password-input'
import { AuthSplit } from '../components/auth-split'
import { PARTNER_TERMS } from './terms'

const field = 'h-13 rounded-2xl bg-white px-4 text-base'
const pwField =
  '[&_input]:h-13 [&_input]:rounded-2xl [&_input]:bg-white [&_input]:px-4 [&_input]:text-base'

async function claim(name: string, accept: boolean) {
  const { error } = await supabase.rpc('claim_partner_account', {
    p_full_name: name,
    p_accept_terms: accept,
  })
  return error
}

export function SignUp() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'details' | 'code'>('details')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  // Someone who confirmed by tapping the email link lands here signed in.
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const meta = data.session?.user.user_metadata
      if (data.session && meta?.accept_terms) {
        const err = await claim(meta.full_name ?? '', true)
        if (!err) navigate({ to: '/dashboard', replace: true })
      }
    })
  }, [navigate])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const rules = [
    { ok: password.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Z]/.test(password), label: 'One capital letter' },
    { ok: /[a-z]/.test(password), label: 'One small letter' },
    {
      ok: /[!@#$%^&*(),.?":{}|<>\\[\]\\/`~_+\-=]/.test(password),
      label: 'One symbol (like #)',
    },
  ]

  async function createAccount(e: React.FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2)
      return toast.error('Please enter your full name.')
    if (!rules.every((r) => r.ok))
      return toast.error('Your password does not meet all the rules yet.')
    if (!agree) return toast.error('Please accept the partner terms.')
    setBusy(true)
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim(), accept_terms: true },
        emailRedirectTo: `${window.location.origin}/sign-up`,
      },
    })
    setBusy(false)
    if (error) return toast.error(error.message)
    setStep('code')
    setCooldown(60)
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    const token = code.replace(/\D/g, '')
    if (token.length < 6) return toast.error('Enter the code from your email.')
    setBusy(true)
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token,
      type: 'email',
    })
    if (error) {
      setBusy(false)
      return toast.error(
        'That code is wrong or has expired. Try again or send a new one.'
      )
    }
    const err = await claim(name.trim(), true)
    setBusy(false)
    if (err) return toast.error(err.message)
    toast.success('Welcome to MoonTrack! Your link is ready.')
    navigate({ to: '/dashboard', replace: true })
  }

  async function resend() {
    setBusy(true)
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
    })
    setBusy(false)
    if (error) return toast.error(error.message)
    toast.success('A new code is on its way.')
    setCooldown(60)
  }

  return (
    <AuthSplit
      badge='Become a partner'
      title={
        <>
          Welcome to the
          <br />
          MoonTech Life
          <br />
          community.
        </>
      }
      text='Get your own link, share it with your people, and earn when they join the 100 Days Tech Challenge.'
      image='/images/auth-welcome.webp'
      imageAlt='A group of young creators welcoming a new member with a high five'
    >
      {step === 'details' ? (
        <>
          <div className='flex flex-col gap-2'>
            <h2 className='text-3xl font-extrabold tracking-tight lg:text-4xl'>
              Create your account
            </h2>
            <p className='text-base text-muted-foreground'>
              It takes a minute. Your link is ready as soon as you confirm your
              email.
            </p>
          </div>
          <form onSubmit={createAccount} className='grid gap-5'>
            <div className='grid gap-2'>
              <Label htmlFor='name'>Full name</Label>
              <Input
                id='name'
                autoComplete='name'
                className={field}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='email'>Email</Label>
              <Input
                id='email'
                type='email'
                autoComplete='email'
                placeholder='you@example.com'
                className={field}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='password'>Password</Label>
              <PasswordInput
                id='password'
                autoComplete='new-password'
                className={pwField}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <ul className='grid grid-cols-2 gap-x-4 gap-y-1.5 pt-1 text-sm'>
                {rules.map((r) => (
                  <li
                    key={r.label}
                    className={cn(
                      'flex items-center gap-2',
                      r.ok ? 'text-[#1f6b3a]' : 'text-muted-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-4 flex-none items-center justify-center rounded-full',
                        r.ok ? 'bg-mint' : 'bg-muted'
                      )}
                    >
                      {r.ok && <Check size={11} strokeWidth={3} />}
                    </span>
                    {r.label}
                  </li>
                ))}
              </ul>
            </div>
            <div className='flex items-start gap-3 rounded-2xl bg-muted px-4 py-3.5'>
              <Checkbox
                id='terms'
                checked={agree}
                onCheckedChange={(v) => setAgree(v === true)}
                className='mt-0.5 size-5 bg-white'
              />
              <Label
                htmlFor='terms'
                className='block text-sm leading-relaxed font-normal'
              >
                I agree to the{' '}
                <Dialog>
                  <DialogTrigger className='font-semibold text-gold underline-offset-4 hover:underline'>
                    partner terms
                  </DialogTrigger>
                  <DialogContent className='rounded-3xl'>
                    <DialogHeader>
                      <DialogTitle>MoonTrack partner terms</DialogTitle>
                    </DialogHeader>
                    <ul className='flex list-disc flex-col gap-2.5 pl-5 text-sm leading-relaxed text-[#4a5060]'>
                      {PARTNER_TERMS.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </DialogContent>
                </Dialog>
                , including no self-referrals.
              </Label>
            </div>
            <Button
              className='h-13 rounded-2xl text-base font-bold'
              disabled={busy}
            >
              {busy && <Loader2 className='animate-spin' />}
              Create my account
            </Button>
            <p className='text-sm text-muted-foreground'>
              Already a partner?{' '}
              <Link
                to='/sign-in'
                className='font-semibold text-gold hover:underline'
              >
                Sign in
              </Link>
            </p>
          </form>
        </>
      ) : (
        <>
          <div className='flex flex-col gap-2'>
            <h2 className='text-3xl font-extrabold tracking-tight lg:text-4xl'>
              Check your email
            </h2>
            <p className='text-base text-muted-foreground'>
              We sent a code to <b className='text-foreground'>{email}</b>.
              Enter it below to confirm your email.
            </p>
          </div>
          <form onSubmit={verify} className='grid gap-5'>
            <div className='grid gap-2'>
              <Label htmlFor='code'>Code</Label>
              <Input
                id='code'
                inputMode='numeric'
                autoComplete='one-time-code'
                maxLength={8}
                placeholder='123456'
                className={cn(
                  field,
                  'text-center text-2xl font-bold tracking-[0.4em]'
                )}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
              />
              <p className='text-sm text-muted-foreground'>
                Not there? Check your spam or promotions folder.
              </p>
            </div>
            <Button
              className='h-13 rounded-2xl text-base font-bold'
              disabled={busy}
            >
              {busy && <Loader2 className='animate-spin' />}
              Confirm and continue
            </Button>
            <div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
              <button
                type='button'
                onClick={resend}
                disabled={busy || cooldown > 0}
                className='font-semibold text-gold hover:underline disabled:text-muted-foreground disabled:no-underline'
              >
                {cooldown > 0
                  ? `Send a new code in ${cooldown}s`
                  : 'Send a new code'}
              </button>
              <button
                type='button'
                onClick={() => {
                  setStep('details')
                  setCode('')
                }}
                className='font-semibold text-muted-foreground hover:underline'
              >
                Change email
              </button>
            </div>
          </form>
        </>
      )}
    </AuthSplit>
  )
}
