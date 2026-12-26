import { createFileRoute } from '@tanstack/react-router'
import { BuilderLoading } from '@/components/page-loading'
import { CvBuilder } from '@/features/cv'

export const Route = createFileRoute('/_authenticated/zero-to-hired/cv')({
  component: CvBuilder,
  // Leave the old page at once, instead of showing it until this one has downloaded.
  pendingComponent: () => (
    <BuilderLoading
      title='My CV'
      subtitle='One small step at a time. It saves as you type.'
      text='Preparing your CV'
    />
  ),
  pendingMs: 0,
  pendingMinMs: 0,
})
