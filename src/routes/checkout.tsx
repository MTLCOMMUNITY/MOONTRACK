import { useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'

// The old AI Web Development checkout is closed. Anyone landing here goes to
// the 100 Days Tech Challenge scholarship page instead.
export const Route = createFileRoute('/checkout')({
  component: ClosedCheckout,
})

function ClosedCheckout() {
  useEffect(() => {
    window.location.replace('https://www.moontechlife.com/scholarship')
  }, [])
  return null
}
