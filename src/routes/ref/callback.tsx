import { useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'

// The old AI Web Development payment return page is closed.
export const Route = createFileRoute('/ref/callback')({
  component: ClosedCallback,
})

function ClosedCallback() {
  useEffect(() => {
    window.location.replace('https://www.moontechlife.com/scholarship')
  }, [])
  return null
}
