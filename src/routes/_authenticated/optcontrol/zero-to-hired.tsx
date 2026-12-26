import { createFileRoute } from '@tanstack/react-router'
import { AdminZeroToHired } from '@/features/admin/zero-to-hired'

export const Route = createFileRoute(
  '/_authenticated/optcontrol/zero-to-hired'
)({
  component: AdminZeroToHired,
})
