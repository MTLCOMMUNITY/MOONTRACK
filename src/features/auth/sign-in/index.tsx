import { Link, useSearch } from '@tanstack/react-router'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })

  return (
    <div className='flex min-h-svh flex-col bg-background lg:h-svh lg:flex-row'>
      {/* Story side */}
      <section className='p-3 lg:w-1/2 lg:p-6'>
        <div className='flex h-full flex-col overflow-hidden rounded-[2rem] bg-[#f3f4f3]'>
          <div className='flex flex-col gap-6 px-6 pt-6 lg:gap-7 lg:px-16 lg:pt-12 xl:px-[76px]'>
            <div className='flex items-center gap-3'>
              <img
                src='/moon-logo.png'
                alt=''
                className='size-10 rounded-full lg:size-12'
              />
              <span className='text-lg font-extrabold tracking-tight lg:text-xl'>
                MoonTech Life
              </span>
            </div>
            <div className='hidden flex-col gap-4 lg:flex'>
              <span className='w-fit rounded-full bg-lavender px-3.5 py-1.5 text-sm font-medium text-[#4b2e83]'>
                MoonTrack · for our partners
              </span>
              <h1 className='text-4xl leading-[1.08] font-extrabold tracking-tight xl:text-5xl'>
                Share the link.
                <br />
                Grow the community.
                <br />
                Get paid for it.
              </h1>
              <p className='max-w-lg text-base leading-relaxed text-[#4a5060]'>
                Track every click and every paid sign-up from your link, and see
                exactly what you are owed, in one place.
              </p>
            </div>
          </div>
          {/* Phone: whole picture. Desktop: full width under the text, bottom cropped by the panel (as designed). */}
          <img
            src='/images/signin-community.webp'
            alt='Four young people celebrating around a laptop and a phone'
            className='mt-auto h-64 w-full object-contain object-bottom sm:h-72 lg:hidden'
          />
          <div className='relative mt-10 hidden min-h-0 flex-1 lg:block'>
            <img
              src='/images/signin-community.webp'
              alt='Four young people celebrating around a laptop and a phone'
              className='absolute inset-x-0 top-0 w-full max-w-none px-2'
            />
          </div>
        </div>
      </section>

      {/* Form side */}
      <section className='flex flex-1 items-center justify-center px-6 py-8 lg:px-12'>
        <div className='flex w-full max-w-md flex-col gap-7'>
          <div className='flex flex-col gap-2'>
            <h2 className='text-3xl font-extrabold tracking-tight lg:text-4xl'>
              Welcome back
            </h2>
            <p className='text-base text-muted-foreground'>
              Sign in to see your link, earnings and payouts.
            </p>
          </div>
          <UserAuthForm redirectTo={redirect} />
          <div className='rounded-2xl bg-muted px-5 py-4 text-sm leading-relaxed text-[#4a5060]'>
            <b className='text-foreground'>New partner?</b>{' '}
            <Link
              to='/sign-up'
              className='font-semibold text-gold underline-offset-4 hover:underline'
            >
              Create your account
            </Link>{' '}
            and get your link in a minute.
          </div>
          <p className='text-sm text-muted-foreground'>
            Need help? Email{' '}
            <a
              href='mailto:team@moontechlife.com'
              className='font-semibold text-gold hover:underline'
            >
              team@moontechlife.com
            </a>
          </p>
        </div>
      </section>
    </div>
  )
}
