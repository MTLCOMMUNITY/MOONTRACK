// Switched off: this belonged to the old AI Web Development program and is no longer used.
// The 100 Days Tech Challenge scholarship uses the website's own payment flow.
declare const Deno: any;

Deno.serve(() =>
  new Response(JSON.stringify({ ok: false, error: 'This service has been retired.' }), {
    status: 410,
    headers: { 'Content-Type': 'application/json' },
  })
)
