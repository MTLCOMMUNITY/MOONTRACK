import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { PastPrograms } from '@/features/history'

export const Route = createFileRoute('/_authenticated/history/')({
  component: PastPrograms,
  validateSearch: z.object({ program: z.string().optional() }),
})
