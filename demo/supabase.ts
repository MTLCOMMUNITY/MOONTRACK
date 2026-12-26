// Stands in for the real database in the test copy: a small Postgres that runs inside the
// visitor's own browser, using the real Zero to Hired rules. It never contacts MoonTrack's database.
import { PGlite } from '@electric-sql/pglite'
import schema from './schema.sql?raw'
import { ADMIN, USER, base, seed } from './seed'
import { openList } from './list'

export const scenario = sessionStorage.getItem('demo') ?? 'locked'
const uid = scenario === 'admin' ? ADMIN : USER

const iso = (v: string) => new Date(v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toISOString()
const parsers = { 1082: (v: string) => v, 1184: iso, 1700: Number }

const ready = (async () => {
  const db = await PGlite.create({ parsers })
  await db.exec(base)
  await db.exec(schema)
  const real = await openList()
  await db.exec(seed(scenario, real))
  // Lets the automatic tests start from a filled in CV.
  const cv = sessionStorage.getItem('demo-cv')
  if (cv) await db.query(`insert into zth_cvs (influencer_id, data) select id, $1::jsonb from influencers where user_id = '${USER}'`, [cv])
  await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated`)
  return db
})()

let queue: Promise<unknown> = Promise.resolve()
type Out = { data: any; error: { message: string } | null }
function run(sql: string, params: unknown[] = [], server = false): Promise<Out> {
  const next = queue.then(async () => {
    const db = await ready
    try {
      if (server) await db.exec('reset role')
      const r = await db.query(sql, params, { parsers })
      return { data: r.rows, error: null }
    } catch (e) {
      return { data: null, error: { message: (e as Error).message } }
    } finally {
      if (server) await db.exec('set role authenticated')
    }
  })
  queue = next
  return next
}

class Query implements PromiseLike<Out> {
  private where: string[] = []
  private args: unknown[] = []
  private tail = ''
  private op = 'select'
  private values: Record<string, unknown> = {}
  private cols = ''
  private one = false
  private table: string
  constructor(table: string) {
    this.table = table
  }
  private add(v: unknown) {
    this.args.push(v)
    return `$${this.args.length}`
  }
  select(cols = '*') {
    this.cols = cols
    return this
  }
  insert(v: Record<string, unknown>) {
    this.op = 'insert'
    this.values = v
    return this
  }
  update(v: Record<string, unknown>) {
    this.op = 'update'
    this.values = v
    return this
  }
  eq(c: string, v: unknown) {
    this.where.push(`${c} = ${this.add(v)}`)
    return this
  }
  in(c: string, v: unknown[]) {
    this.where.push(`${c} = any(${this.add(v)})`)
    return this
  }
  is(c: string, _: null) {
    this.where.push(`${c} is null`)
    return this
  }
  gte(c: string, v: unknown) {
    this.where.push(`${c} >= ${this.add(v)}`)
    return this
  }
  order(c: string, o?: { ascending?: boolean }) {
    this.tail += `${this.tail ? ',' : ' order by'} ${c} ${o?.ascending === false ? 'desc' : 'asc'}`
    return this
  }
  limit(n: number) {
    this.tail += ` limit ${n}`
    return this
  }
  single() {
    this.one = true
    return this
  }
  maybeSingle = this.single
  async go(): Promise<Out> {
    const keys = Object.keys(this.values)
    const cond = () => (this.where.length ? ` where ${this.where.join(' and ')}` : '')
    let sql: string
    if (this.op === 'insert')
      sql = `insert into ${this.table} (${keys.join()}) values (${keys.map((k) => this.add(this.values[k])).join()}) returning *`
    else if (this.op === 'update')
      sql = `update ${this.table} set ${keys.map((k) => `${k} = ${this.add(this.values[k])}`).join()}${cond()} returning *`
    else {
      const join = /conversions\s*\(/.test(this.cols)
        ? `, (select jsonb_build_object('student_name', c.student_name, 'student_email', c.student_email) from conversions c where c.id = t.conversion_id) as conversions`
        : /payments\s*\(/.test(this.cols)
          ? `, (select coalesce(jsonb_agg(jsonb_build_object('amount', p.amount, 'commission_earned', p.commission_earned)), '[]') from payments p where p.conversion_id = t.id) as payments`
          : /influencers\s*\(/.test(this.cols)
            ? `, (select jsonb_build_object('full_name', i.full_name, 'email', i.email) from influencers i where i.id = t.influencer_id) as influencers`
            : ''
      sql = `select t.*${join} from ${this.table} t${cond()}${this.tail}`
    }
    const r = await run(sql, this.args)
    if (this.one && r.data) return { ...r, data: r.data[0] ?? null }
    return r
  }
  then<A, B>(ok?: ((v: Out) => A | PromiseLike<A>) | null, no?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.go().then(ok, no)
  }
}

async function checkLinks() {
  const due = await run('select * from zth_links_due(100, true)', [], true)
  let hidden = 0
  for (const e of due.data) {
    const dead = e.apply_url.startsWith('https://example.com') && e.apply_url.includes('dead')
    const r = await run(`select zth_record_link($1, $2, $3) as s`, [e.id, dead ? 'dead' : 'ok', dead ? 'Page not found (404)' : null], true)
    if (r.data?.[0]?.s === 'hidden') hidden++
  }
  await run(`insert into zth_link_runs (checked, hidden) values ($1, $2) returning id`, [due.data.length, hidden], true)
  return { checked: due.data.length, hidden, unsure: 0, left: 0 }
}

/** For the "Add a paid person" button in the test bar. */
export const addPaid = () =>
  run(
    `with i as (select id from influencers where user_id = '${USER}'), c as (insert into conversions (influencer_id, student_name, payment_status) select id, 'New Test Person', 'paid' from i returning id, influencer_id)
     insert into payments (conversion_id, influencer_id, payment_date) select id, influencer_id, greatest(now(), '2026-12-26T00:00+01') from c returning id`,
    [],
    true
  )

// Pictures stay in this browser tab only.
const pictures = new Map<string, string>()
;(window as any).__pictures = pictures
const storage = {
  from: () => ({
    async upload(path: string, blob: Blob) {
      const url = await new Promise<string>((yes) => {
        const r = new FileReader()
        r.onload = () => yes(String(r.result))
        r.readAsDataURL(blob)
      })
      pictures.set(path, url)
      return { data: { path }, error: null }
    },
    getPublicUrl: (path: string) => ({ data: { publicUrl: pictures.get(path) ?? '' } }),
    list: async (folder: string) => ({ data: [...pictures.keys()].filter((p) => p.startsWith(folder)).map((p) => ({ name: p.split('/')[1] })), error: null }),
    remove: async (paths: string[]) => ({ data: paths.map((p) => pictures.delete(p)), error: null }),
  }),
}

const user = { id: uid, email: scenario === 'admin' ? 'admin@test.example' : 'ada@test.example', user_metadata: {} }
const session = { user, access_token: 'demo' }
const channel: any = { on: () => channel, subscribe: () => channel, unsubscribe: () => {} }

export const supabase: any = {
  storage,
  from: (t: string) => new Query(t),
  async rpc(name: string, args: Record<string, unknown> = {}) {
    const keys = Object.keys(args)
    const call = `${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join()})`
    const vals = keys.map((k) => (['p_rows', 'p_data', 'p_draft', 'p_page'].includes(k) ? JSON.stringify(args[k]) : args[k]))
    if (name === 'zth_cv_save' && (window as any).__failCv) return { data: null, error: { message: 'offline' } }
    if (name === 'zth_admin_members') return run(`select * from ${call}`)
    const r = await run(`select ${call} as v`, vals)
    return r.data ? { data: r.data[0].v, error: null } : r
  },
  functions: { invoke: async () => ({ data: await checkLinks(), error: null }) },
  auth: {
    getSession: async () => ({ data: { session }, error: null }),
    getUser: async () => ({ data: { user }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }),
    signInWithPassword: async () => ({ data: { user, session }, error: null }),
  },
  channel: () => channel,
  removeChannel: () => {},
}

// The only server addresses MoonTrack calls directly.
const realFetch = window.fetch.bind(window)
window.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input)
  if (!url.includes('/functions/v1/')) return realFetch(input, init)
  if (url.endsWith('admin-get-influencers')) {
    const r = await run('select *, true as invite_accepted from influencers order by full_name')
    return new Response(JSON.stringify(r.data), { status: 200 })
  }
  return new Response(JSON.stringify({ error: 'Switched off in the test copy' }), { status: 400 })
}

// For the automatic tests.
;(window as any).__call = async (n: string, a: Record<string, unknown>) => (await supabase.rpc(n, a)).data
