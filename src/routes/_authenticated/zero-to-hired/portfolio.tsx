import { createFileRoute } from '@tanstack/react-router'
import { PageLoading } from '@/components/page-loading'
import { PortfolioBuilder } from '@/features/portfolio'

export const Route = createFileRoute('/_authenticated/zero-to-hired/portfolio')(
  {
    component: PortfolioBuilder,
    // Leave the old page at once, instead of showing it until this one has downloaded.
    pendingComponent: PageLoading,
    pendingMs: 0,
    pendingMinMs: 0,
  }
)
