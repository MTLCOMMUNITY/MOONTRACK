import { useState, useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { AuthSplit } from '../components/auth-split'

const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email.' : undefined),
  }),
})

export function ForgotPassword() {
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockoutTime, setLockoutTime] = useState<number | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
    },
  })

  useEffect(() => {
    if (lockoutTime === null) return
    if (lockoutTime <= 0) {
      setLockoutTime(null)
      setFailedAttempts(0)
      return
    }
    const timer = setTimeout(() => {
      setLockoutTime(lockoutTime - 1)
    }, 1000)
    return () => clearTimeout(timer)
  }, [lockoutTime])

  async function onSubmit(data: z.infer<typeof formSchema>) {
    if (lockoutTime !== null) {
      toast.error(`Too many attempts. Please wait ${lockoutTime} seconds.`)
      return
    }

    setIsLoading(true)
    try {
      const redirectOrigin =
        typeof window !== 'undefined'
          ? window.location.origin
          : 'https://moontrack.moontechlife.com'
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${redirectOrigin}/update-password`,
      })

      // Increment attempt counter to prevent email spamming/flooding
      const nextAttempts = failedAttempts + 1
      setFailedAttempts(nextAttempts)
      if (nextAttempts >= 5) {
        setLockoutTime(60)
        toast.error('Too many password reset requests. Please wait 60 seconds.')
        return
      }

      if (error) {
        // eslint-disable-next-line no-console
        console.warn('Password reset error:', error.message)
      }

      setIsSuccess(true)
      toast.success(
        'If the email is registered, a password reset link has been sent!'
      )
    } catch {
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthSplit
      badge='It happens to all of us'
      title={
        <>
          Forgot your password?
          <br />
          Let's get you back in.
        </>
      }
      text="Tell us the email you use for MoonTrack and we'll send you a link to choose a new password."
      image='/images/auth-forgot.webp'
      imageAlt='A young man scratching his head, trying to remember his password'
    >
      <div className='flex flex-col gap-2'>
        <h2 className='text-3xl font-extrabold tracking-tight lg:text-4xl'>
          {isSuccess ? 'Check your email' : 'Reset your password'}
        </h2>
        <p className='text-base text-muted-foreground'>
          {isSuccess
            ? 'If that email has a MoonTrack account, a reset link is on its way.'
            : "Enter your email and we'll send you a reset link."}
        </p>
      </div>
      {isSuccess ? (
        <div className='flex flex-col gap-5'>
          <div className='rounded-2xl bg-mint px-5 py-4 text-sm leading-relaxed text-[#1f6b3a]'>
            Open the link in the email to choose a new password. If it doesn't
            arrive in a few minutes, check your spam or promotions folder.
          </div>
          <Link
            to='/sign-in'
            className='self-start text-sm font-bold text-gold underline-offset-4 hover:underline'
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='grid gap-5'>
            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type='email'
                      placeholder='you@example.com'
                      autoComplete='email'
                      className='h-13 rounded-2xl bg-white px-4 text-base'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              className='mt-2 h-13 rounded-2xl text-base font-bold'
              disabled={isLoading || lockoutTime !== null}
            >
              {isLoading && <Loader2 className='animate-spin' />}
              {lockoutTime !== null
                ? `Please wait ${lockoutTime}s`
                : 'Send reset link'}
            </Button>
            <p className='text-sm text-muted-foreground'>
              Remembered it?{' '}
              <Link
                to='/sign-in'
                className='font-semibold text-gold hover:underline'
              >
                Sign in
              </Link>
            </p>
          </form>
        </Form>
      )}
    </AuthSplit>
  )
}
