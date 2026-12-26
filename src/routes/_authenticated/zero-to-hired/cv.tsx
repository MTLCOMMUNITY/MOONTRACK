import { createFileRoute } from '@tanstack/react-router'
import { CvBuilder } from '@/features/cv'

export const Route = createFileRoute('/_authenticated/zero-to-hired/cv')({
  component: CvBuilder,
})
