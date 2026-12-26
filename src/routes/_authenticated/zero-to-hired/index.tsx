import { createFileRoute } from '@tanstack/react-router'
import { PageLoading } from '@/components/page-loading'
import { ZeroToHired } from '@/features/zero-to-hired'

export const Route = createFileRoute('/_authenticated/zero-to-hired/')({
  component: ZeroToHired,
  // Leave the old page at once, instead of showing it until this one has downloaded.
  pendingComponent: PageLoading,
  pendingMs: 0,
  pendingMinMs: 0,
})
