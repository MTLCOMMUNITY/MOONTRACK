import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'

/** Shown straight after a tap, while the next page downloads. */
export function PageLoading() {
  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <span role='status' className='sr-only'>
          Loading
        </span>
        <Skeleton className='h-10 w-56 rounded-2xl' />
        <Skeleton className='h-56 w-full rounded-3xl' />
      </Main>
    </>
  )
}
