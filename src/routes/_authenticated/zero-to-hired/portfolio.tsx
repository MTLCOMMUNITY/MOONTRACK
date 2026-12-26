import { createFileRoute } from '@tanstack/react-router'
import { PortfolioBuilder } from '@/features/portfolio'

export const Route = createFileRoute('/_authenticated/zero-to-hired/portfolio')(
  {
    component: PortfolioBuilder,
  }
)
