import { createFileRoute, isRedirect, redirect } from '@tanstack/react-router'
import { signInUrl } from '@/lib/session'
import { supabase } from '@/lib/supabase'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { AppLoading } from '@/components/page-loading'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    // Remember where they were going, so sign in can take them there.
    const signIn = () => redirect({ href: signInUrl(location.href) })
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        throw signIn()
      }
    } catch (err) {
      // Re-throw TanStack Router redirects — they must propagate
      if (isRedirect(err)) throw err

      // For any other error (network, Supabase down, etc.)
      // redirect to sign-in rather than showing a 500
      // eslint-disable-next-line no-console
      console.error('[MoonTrack] Session check failed:', err)
      throw signIn()
    }
  },
  component: AuthenticatedLayout,
  // Without this the screen goes empty between the first circle and the page.
  pendingComponent: AppLoading,
  pendingMs: 0,
  pendingMinMs: 0,
})
