import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/password-input'
import { AuthSplit } from '../components/auth-split'

export function UpdatePassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const [isInvite] = useState(() => {
    try {
      return sessionStorage.getItem('mt-auth-flow') === 'invite'
    } catch {
      return false
    }
  })

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters long')
      return
    }
    if (!/[A-Z]/.test(password)) {
      toast.error('Password must contain at least one uppercase letter')
      return
    }
    if (!/[a-z]/.test(password)) {
      toast.error('Password must contain at least one lowercase letter')
      return
    }
    if (!/[!@#$%^&*(),.?":{}|<>\\[\]\\/`~_+\-=]/.test(password)) {
      toast.error('Password must contain at least one symbol')
      return
    }

    // eslint-disable-next-line security/detect-possible-timing-attacks
    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      })

      if (error) throw error

      try {
        sessionStorage.removeItem('mt-auth-flow')
      } catch {
        // ignore
      }
      toast.success(
        isInvite ? 'Welcome to MoonTrack!' : 'Your new password is saved.'
      )
      navigate({ to: '/' })
    } catch (err) {
      const error = err as Error
      toast.error(error.message || 'Failed to update password')
    } finally {
      setLoading(false)
    }
  }

  const rules = [
    { ok: password.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Z]/.test(password), label: 'One capital letter' },
    { ok: /[a-z]/.test(password), label: 'One small letter' },
    {
      ok: /[!@#$%^&*(),.?":{}|<>\\[\]\\/`~_+\-=]/.test(password),
      label: 'One symbol, like ! or @',
    },
  ]
  const field =
    '[&_input]:h-13 [&_input]:rounded-2xl [&_input]:bg-white [&_input]:px-4 [&_input]:text-base'

  return (
    <AuthSplit
      badge={isInvite ? "You're in" : 'Almost there'}
      title={
        isInvite ? (
          <>
            Welcome to the
            <br />
            MoonTech Life
            <br />
            community.
          </>
        ) : (
          <>
            New password,
            <br />
            same you.
          </>
        )
      }
      text={
        isInvite
          ? 'You are now a MoonTrack partner. Every person you bring in starts their tech journey with us, and you earn when they join.'
          : 'Choose a new password and you will be back to your link, earnings and payouts.'
      }
      image={
        isInvite ? '/images/auth-welcome.webp' : '/images/auth-forgot.webp'
      }
      imageAlt={
        isInvite
          ? 'A group of young creators welcoming a new member with a high five'
          : 'A young man scratching his head, trying to remember his password'
      }
    >
      <div className='flex flex-col gap-2'>
        <h2 className='text-3xl font-extrabold tracking-tight lg:text-4xl'>
          {isInvite ? 'Create your password' : 'Choose a new password'}
        </h2>
        <p className='text-base text-muted-foreground'>
          {isInvite
            ? 'One last step to set up your account.'
            : 'You will use it the next time you sign in.'}
        </p>
      </div>
      <form onSubmit={handleUpdate} className='grid gap-5'>
        <div className='grid gap-2'>
          <Label htmlFor='password'>
            {isInvite ? 'Password' : 'New password'}
          </Label>
          <PasswordInput
            id='password'
            className={field}
            autoComplete='new-password'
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
        <div className='grid gap-2'>
          <Label htmlFor='confirm-password'>Type it again</Label>
          <PasswordInput
            id='confirm-password'
            className={field}
            autoComplete='new-password'
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <Button
          type='submit'
          className='mt-2 h-13 rounded-2xl text-base font-bold'
          disabled={loading}
        >
          {loading && <Loader2 className='animate-spin' />}
          {loading
            ? 'Saving…'
            : isInvite
              ? 'Create my account'
              : 'Save new password'}
        </Button>
      </form>
    </AuthSplit>
  )
}
