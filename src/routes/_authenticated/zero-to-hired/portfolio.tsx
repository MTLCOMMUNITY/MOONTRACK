import { createFileRoute } from '@tanstack/react-router'
import { BuilderLoading } from '@/components/page-loading'
import { PortfolioBuilder } from '@/features/portfolio'

export const Route = createFileRoute('/_authenticated/zero-to-hired/portfolio')(
  {
    component: PortfolioBuilder,
    // Leave the old page at once, instead of showing it until this one has downloaded.
    pendingComponent: () => (
      <BuilderLoading
        title='My portfolio'
        subtitle='One page that shows your work, with a link you can send to anyone.'
        text='Preparing your portfolio'
      />
    ),
    pendingMs: 0,
    pendingMinMs: 0,
  }
)
