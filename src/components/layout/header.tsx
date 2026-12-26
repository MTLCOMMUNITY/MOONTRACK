import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { SidebarTrigger } from '@/components/ui/sidebar'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      setOffset(document.body.scrollTop || document.documentElement.scrollTop)
    }

    // Add scroll listener to the body
    document.addEventListener('scroll', onScroll, { passive: true })

    // Clean up the event listener on unmount
    return () => document.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        // Stays at the top on phones, so the menu is always one tap away.
        'z-50 h-16 bg-background max-md:sticky max-md:top-0 md:h-20',
        !children && 'md:hidden',
        fixed && 'header-fixed peer/header sticky top-0 w-[inherit]',
        offset > 10 && fixed ? 'shadow' : 'shadow-none',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-full items-center gap-3 p-4 sm:gap-4 md:px-10 md:pt-8 [&_h1]:font-bold md:[&_h1]:text-3xl md:[&_h1]:font-extrabold',
          offset > 10 &&
            fixed &&
            'after:absolute after:inset-0 after:-z-10 after:bg-background/20 after:backdrop-blur-lg'
        )}
      >
        <SidebarTrigger
          variant='outline'
          aria-label='Open menu'
          // Admin headers are already full, so there it grows without taking more room.
          className={cn(
            'size-11 md:hidden [&_svg]:size-6!',
            !!children && '-mx-2'
          )}
        />
        <img
          src='/moon-logo.png'
          alt=''
          className='size-8 shrink-0 rounded-full md:hidden'
        />
        {!children && (
          <span className='me-auto text-base font-extrabold tracking-tight'>
            MoonTech Life
          </span>
        )}
        {children}
      </div>
    </header>
  )
}
