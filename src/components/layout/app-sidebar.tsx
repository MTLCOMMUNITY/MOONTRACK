import { IconBriefcase, IconHistory, IconX } from '@tabler/icons-react'
import { useLayout } from '@/context/layout-provider'
import { useCurrentUser } from '@/hooks/use-current-user'
import { usePastPrograms } from '@/hooks/use-past-programs'
import { useZthStatus } from '@/hooks/use-zero-to-hired'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { sidebarData, adminNavGroups } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const { setOpenMobile } = useSidebar()
  const currentUser = useCurrentUser()
  const { hasPast } = usePastPrograms()
  // Null for blocked emails, so their menu does not change. Sits right under Profile and bank.
  const { data: zth } = useZthStatus(currentUser.isAdmin ? '' : currentUser.id)

  const baseGroups =
    currentUser.loading && !currentUser.email
      ? []
      : currentUser.isAdmin
        ? adminNavGroups
        : hasPast
          ? sidebarData.navGroups.map((g) => ({
              ...g,
              items: [
                ...g.items.slice(0, -1),
                { title: 'Past programs', url: '/history', icon: IconHistory },
                ...g.items.slice(-1),
              ],
            }))
          : sidebarData.navGroups

  const navGroups =
    zth && !currentUser.isAdmin
      ? baseGroups.map((g) => ({
          ...g,
          items: g.items.flatMap((item) =>
            item.url !== '/bank'
              ? [item]
              : [
                  item,
                  {
                    title: 'Zero to Hired',
                    url: '/zero-to-hired',
                    icon: IconBriefcase,
                    badge:
                      zth.state === 'locked'
                        ? `${zth.paid}/${zth.needed}`
                        : zth.state === 'ready'
                          ? 'Open'
                          : undefined,
                  },
                ]
          ),
        }))
      : baseGroups

  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader className='px-3 pt-6 pb-4'>
        <SidebarMenu>
          <SidebarMenuItem className='flex items-center gap-2'>
            <SidebarMenuButton
              size='lg'
              asChild
              className='hover:bg-transparent active:bg-transparent'
            >
              <a href={currentUser.isAdmin ? '/optcontrol' : '/dashboard'}>
                <img
                  src='/moon-logo.png'
                  alt=''
                  className='size-10 shrink-0 rounded-full object-contain'
                />
                <span className='truncate text-lg font-extrabold tracking-tight text-foreground'>
                  MoonTech Life
                </span>
              </a>
            </SidebarMenuButton>
            <SidebarTrigger
              aria-label='Collapse menu'
              className='hidden text-muted-foreground group-data-[collapsible=icon]:hidden md:inline-flex'
            />
            <Button
              variant='outline'
              size='icon'
              aria-label='Close menu'
              onClick={() => setOpenMobile(false)}
              className='size-11 md:hidden'
            >
              <IconX className='size-6' />
            </Button>
          </SidebarMenuItem>
          {/* The closed menu on a computer is a thin strip. This opens it again. */}
          <SidebarMenuItem className='hidden justify-center pt-2 group-data-[collapsible=icon]:flex'>
            <SidebarTrigger
              variant='outline'
              aria-label='Open menu'
              title='Open menu'
              className='size-9 shrink-0 bg-white [&_svg]:size-5!'
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className='px-1'>
        {navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='gap-3 px-3 pb-5'>
        {!currentUser.isAdmin && !currentUser.loading && (
          <div className='rounded-2xl bg-[#464c54] p-4 text-sm leading-relaxed text-white group-data-[collapsible=icon]:hidden'>
            <p className='mb-1 text-xs text-[#d9dbe0]'>Need help?</p>
            <p>
              Message the MTL team on WhatsApp or email{' '}
              <a
                href='mailto:team@moontechlife.com'
                className='underline underline-offset-2'
              >
                team@moontechlife.com
              </a>
            </p>
          </div>
        )}
        <NavUser user={currentUser} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
