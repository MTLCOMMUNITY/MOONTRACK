import {
  IconSmartHome,
  IconChartLine,
  IconShare,
  IconUser,
  IconCash,
  IconLayoutDashboard,
  IconLink,
  IconSettings,
  IconUserCog,
  IconPalette,
  IconBell,
  IconUsers,
  IconChartBar,
  IconCreditCard,
  IconBuildingBank,
  IconAdjustments,
  IconReport,
  IconHistory,
  IconBriefcase,
} from '@tabler/icons-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'Influencer',
    email: '',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [
    {
      name: 'MoonTrack',
      logo: IconLayoutDashboard,
      plan: 'MoonTech Life',
    },
  ],
  navGroups: [
    {
      title: 'Menu',
      items: [
        { title: 'Home', url: '/dashboard', icon: IconSmartHome },
        { title: 'Earnings', url: '/earnings', icon: IconChartLine },
        { title: 'Payouts', url: '/payouts', icon: IconCreditCard },
        { title: 'Referral Links', url: '/referrals', icon: IconShare },
        { title: 'Profile and bank', url: '/bank', icon: IconUser },
        { title: 'Settings', url: '/settings', icon: IconSettings },
      ],
    },
  ],
}

// Admin nav groups — only shown when isAdmin = true
export const adminNavGroups = [
  {
    title: 'Control Panel',
    items: [
      {
        title: 'Overview',
        url: '/optcontrol',
        icon: IconChartBar,
      },
      {
        title: 'Influencers',
        url: '/optcontrol/influencers',
        icon: IconUsers,
      },
      {
        title: 'Conversions',
        url: '/optcontrol/conversions',
        icon: IconCreditCard,
      },
      {
        title: 'Referral Links',
        url: '/optcontrol/referrals',
        icon: IconLink,
      },
      {
        title: 'Payments',
        url: '/optcontrol/payments',
        icon: IconCash,
      },
      {
        title: 'Past programs',
        url: '/optcontrol/past-programs',
        icon: IconHistory,
      },
      {
        title: 'Payouts',
        url: '/optcontrol/payouts',
        icon: IconBuildingBank,
      },
      {
        title: 'Reports',
        url: '/optcontrol/reports',
        icon: IconReport,
      },
      {
        title: 'Zero to Hired',
        url: '/optcontrol/zero-to-hired',
        icon: IconBriefcase,
      },
    ],
  },
  {
    title: 'Admin Settings',
    items: [
      {
        title: 'Platform Settings',
        url: '/optcontrol/settings',
        icon: IconAdjustments,
      },
      {
        title: 'Profile',
        url: '/settings',
        icon: IconUserCog,
      },
      {
        title: 'Appearance',
        url: '/settings/appearance',
        icon: IconPalette,
      },
      {
        title: 'Notifications',
        url: '/settings/notifications',
        icon: IconBell,
      },
    ],
  },
]
