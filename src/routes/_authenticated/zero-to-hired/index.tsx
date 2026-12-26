import { createFileRoute } from '@tanstack/react-router'
import { ZeroToHired } from '@/features/zero-to-hired'

export const Route = createFileRoute('/_authenticated/zero-to-hired/')({
  component: ZeroToHired,
})
