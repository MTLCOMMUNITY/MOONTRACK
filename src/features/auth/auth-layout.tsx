type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='container grid h-svh max-w-none items-center justify-center bg-background'>
      <div className='mx-auto flex w-full max-w-sm flex-col justify-center space-y-6 py-8 sm:p-8'>
        {/* Brand header */}
        <div className='flex flex-col items-center gap-2 text-center'>
          <img
            src='/moon-logo.png'
            alt=''
            className='size-14 rounded-full object-contain'
          />
          <div>
            <h1 className='text-2xl font-extrabold tracking-tight'>
              MoonTech Life
            </h1>
            <p className='text-sm text-muted-foreground'>MoonTrack</p>
          </div>
        </div>

        {children}

        {/* Footer */}
        <p className='text-center text-sm text-muted-foreground'>
          Need help? Email{' '}
          <a
            href='mailto:team@moontechlife.com'
            className='font-semibold text-gold hover:underline'
          >
            team@moontechlife.com
          </a>
        </p>
      </div>
    </div>
  )
}
