import { IconArrowLeft } from '@tabler/icons-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeading } from '@/components/mt'
import { Preparing } from '@/components/preparing'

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

/** The same picture the builders show while they load, so nothing jumps or blinks in between. */
export function BuilderLoading({
  title,
  subtitle,
  text,
}: {
  title: string
  subtitle: string
  text: string
}) {
  return (
    <>
      <Header />
      <Main className='flex flex-col gap-6 md:py-10'>
        <div className='flex flex-col gap-3'>
          <span className='flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-gold'>
            <IconArrowLeft size={18} /> Zero to Hired
          </span>
          <PageHeading title={title} subtitle={subtitle} />
        </div>
        <Preparing text={text} />
      </Main>
    </>
  )
}

/** The same circle index.html shows, while we check who is signed in. */
export function AppLoading() {
  return <div className='mt-boot' role='status' aria-label='Loading' />
}
