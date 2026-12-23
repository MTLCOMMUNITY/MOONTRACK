import { Outlet } from '@tanstack/react-router'
import { Palette, UserCog } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeading } from '@/components/mt'
import { SidebarNav } from './components/sidebar-nav'

const sidebarNavItems = [
  {
    title: 'Profile',
    href: '/settings',
    icon: <UserCog size={18} />,
  },

  {
    title: 'Appearance',
    href: '/settings/appearance',
    icon: <Palette size={18} />,
  },
]

export function Settings() {
  return (
    <>
      <Header />

      <Main fixed className='gap-6 md:py-10'>
        <PageHeading
          title='Settings'
          subtitle='Your account details and how MoonTrack looks.'
        />
        <div className='flex flex-1 flex-col space-y-2 overflow-hidden md:space-y-2 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <aside className='top-0 lg:sticky lg:w-1/5'>
            <SidebarNav items={sidebarNavItems} />
          </aside>
          <div className='flex w-full overflow-y-hidden rounded-3xl border bg-white p-5 md:p-7'>
            <Outlet />
          </div>
        </div>
      </Main>
    </>
  )
}
