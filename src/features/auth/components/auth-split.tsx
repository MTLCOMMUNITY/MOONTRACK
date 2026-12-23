import type { ReactNode } from 'react'

/** Split-screen layout shared by the sign-up, forgot and reset password pages.
 *  Same look as the sign-in page: story panel on the left, form on the right. */
export function AuthSplit({
  badge,
  title,
  text,
  image,
  imageAlt,
  children,
}: {
  badge: string
  title: ReactNode
  text: string
  image: string
  imageAlt: string
  children: ReactNode
}) {
  return (
    <div className='flex min-h-svh flex-col bg-background lg:h-svh lg:flex-row'>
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
                {badge}
              </span>
              <h1 className='text-4xl leading-[1.08] font-extrabold tracking-tight xl:text-5xl'>
                {title}
              </h1>
              <p className='max-w-lg text-base leading-relaxed text-[#4a5060]'>
                {text}
              </p>
            </div>
          </div>
          <img
            src={image}
            alt={imageAlt}
            className='mt-auto h-64 w-full object-contain object-bottom sm:h-72 lg:hidden'
          />
          <div className='relative mt-10 hidden min-h-0 flex-1 lg:block'>
            <img
              src={image}
              alt={imageAlt}
              className='absolute inset-x-0 top-0 w-full max-w-none px-2'
            />
          </div>
        </div>
      </section>

      <section className='flex flex-1 items-center justify-center px-6 py-8 lg:px-12'>
        <div className='flex w-full max-w-md flex-col gap-7'>
          {children}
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
