import { createFileRoute } from '@tanstack/react-router'
import { AdminPastPrograms } from '@/features/admin/past-programs'

export const Route = createFileRoute(
  '/_authenticated/optcontrol/past-programs'
)({
  component: AdminPastPrograms,
})
