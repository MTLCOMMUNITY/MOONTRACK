import { clean } from './text'
import { type Cv, type Track, isEmptyRow } from './types'

type Guide = {
  name: string
  /** The job title printed under their name. */
  role: string
  does: string
  skills: string[]
  project: { title: string; made: string; tools: string; link: string }
  did: string
}

export const GUIDES: Record<Track, Guide> = {
  'product-design': {
    name: 'Product Design',
    role: 'Product Designer',
    does: 'Designs app and website screens that are easy to use',
    skills: [
      'Figma',
      'Wireframes',
      'Prototypes',
      'User research',
      'User flows',
      'Design systems',
      'Usability testing',
      'Mobile app design',
      'Website design',
      'FigJam',
    ],
    project: {
      title: 'Food delivery app screens',
      made: 'Designed 8 phone screens for ordering food, from choosing a meal to paying. Tested them with 3 friends and made the pay button easier to find.',
      tools: 'Figma, FigJam',
      link: 'behance.net/yourname/food-app',
    },
    did: 'Designed the home page and sign up screens for their website. Made changes after each review call.',
  },
  'web-development': {
    name: 'Web Development',
    role: 'Web Developer',
    does: 'Builds websites that work well on phones and computers',
    skills: [
      'HTML',
      'CSS',
      'JavaScript',
      'React',
      'Tailwind CSS',
      'Git',
      'GitHub',
      'Node.js',
      'WordPress',
      'APIs',
      'SQL',
    ],
    project: {
      title: 'Barber shop booking website',
      made: 'Built a website where people pick a time and book a haircut. It works on phones and sends the shop an email for each booking.',
      tools: 'HTML, CSS, JavaScript',
      link: 'github.com/yourname/barber-booking',
    },
    did: 'Built three pages for their website and fixed how the menu showed on phones.',
  },
  'data-analysis': {
    name: 'Data Analysis',
    role: 'Data Analyst',
    does: 'Cleans data and turns it into clear charts and reports',
    skills: [
      'Excel',
      'Google Sheets',
      'SQL',
      'Power BI',
      'Tableau',
      'Python',
      'Data cleaning',
      'Charts',
      'Dashboards',
      'Report writing',
    ],
    project: {
      title: 'Shop sales dashboard',
      made: 'Cleaned one year of practice sales data and made a dashboard that shows the best selling products for each month.',
      tools: 'Excel, Power BI',
      link: 'A link to your dashboard or report',
    },
    did: 'Kept the weekly sales sheet up to date and made a chart for the Monday meeting.',
  },
  cybersecurity: {
    name: 'Cybersecurity',
    role: 'Cybersecurity Analyst',
    does: 'Checks systems for security problems and writes clear reports',
    skills: [
      'Network basics',
      'Linux',
      'Wireshark',
      'Nmap',
      'Security reports',
      'Log checking',
      'Risk checks',
      'Password safety',
      'Phishing checks',
      'Splunk',
    ],
    project: {
      title: 'Home network security check',
      made: 'Checked a home network for open ports and weak passwords, then wrote a 2 page report with steps to fix each problem.',
      tools: 'Nmap, Wireshark',
      link: 'A link to your report or write up',
    },
    did: 'Set up two step login for staff accounts and wrote a one page guide on spotting fake emails.',
  },
  'digital-marketing': {
    name: 'Digital Marketing',
    role: 'Digital Marketer',
    does: 'Plans posts, writes captions and checks what people respond to',
    skills: [
      'Content planning',
      'Caption writing',
      'Canva',
      'Meta Ads',
      'Google Ads',
      'Google Analytics',
      'SEO',
      'Email marketing',
      'Instagram',
      'TikTok',
    ],
    project: {
      title: 'Instagram plan for a cake shop',
      made: 'Planned and wrote 12 Instagram posts for a cake shop. Made the pictures and checked which posts got the most replies.',
      tools: 'Canva, Instagram',
      link: 'A link to the page or your plan',
    },
    did: 'Posted three times a week on Instagram and replied to customer messages.',
  },
  'ai-automation': {
    name: 'AI Automation',
    role: 'AI Automation Specialist',
    does: 'Connects apps so that repeated tasks run by themselves',
    skills: [
      'Make',
      'Zapier',
      'n8n',
      'ChatGPT',
      'Claude',
      'Prompt writing',
      'Google Sheets',
      'APIs',
      'Webhooks',
      'Airtable',
      'Chatbots',
    ],
    project: {
      title: 'Automatic reply for new customers',
      made: 'Made a flow that takes each new form reply, saves it in a sheet and sends the person a welcome email.',
      tools: 'Make, Google Sheets, Gmail',
      link: 'A link to a short screen recording',
    },
    did: 'Set up a flow that sends new orders from a form to the team chat.',
  },
  'video-editing': {
    name: 'Video Editing',
    role: 'Video Editor',
    does: 'Edits short videos for social media',
    skills: [
      'CapCut',
      'Premiere Pro',
      'DaVinci Resolve',
      'After Effects',
      'Short videos',
      'Captions',
      'Colour correction',
      'Sound cleaning',
      'Motion graphics',
      'Storytelling',
    ],
    project: {
      title: 'Three short videos for a food page',
      made: 'Edited three 30 second cooking videos with captions, music and clean sound, ready for TikTok and Instagram.',
      tools: 'CapCut, Premiere Pro',
      link: 'youtube.com/yourvideo',
    },
    did: 'Edited two videos a week, added captions and fixed the sound.',
  },
}

export const isTrack = (t: string): t is Track =>
  Object.keys(GUIDES).includes(t)
export const guideFor = (t: string): Guide | null =>
  isTrack(t)
    ? (Object.entries(GUIDES).find(([k]) => k === t)?.[1] ?? null)
    : null

/** "Junior Product Designer", exactly as it prints under their name. */
export function titleFor(cv: Pick<Cv, 'track' | 'level'>) {
  const role = guideFor(cv.track)?.role ?? ''
  if (!role || cv.level === 'none') return role
  return `${cv.level === 'aspiring' ? 'Aspiring' : 'Junior'} ${role}`
}

const list = (a: string[]) =>
  a.length < 2
    ? a.join('')
    : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`

/** Starting points made only from what they typed. Anything missing is left out, never invented. */
export function summaryIdeas(cv: Cv): string[] {
  const g = guideFor(cv.track)
  if (!g) return []
  const place = clean(cv.location)
  const skills = list(cv.skills.slice(0, 3).map(clean))
  const project = clean(cv.projects.find((p) => p.title.trim())?.title ?? '')
  const job = cv.jobs.find(
    (j) => !isEmptyRow(j) && j.role.trim() && j.company.trim()
  )
  const role = titleFor(cv)
  // Nobody hires an "aspiring" anything, so the job they want is a junior one.
  const wanted = cv.level === 'none' ? g.role : `junior ${g.role}`
  const a = /^[aeiou]/i.test(wanted) ? 'an' : 'a'
  const join = (...p: (string | false)[]) => p.filter(Boolean).join(' ')
  return [
    join(
      `${role}${place ? ` in ${place}` : ''}.`,
      `${g.does}.`,
      !!skills && `Works with ${skills}.`
    ),
    !!project &&
      join(
        `Recent project: ${project}.`,
        !!skills && `Used ${skills}.`,
        `Looking for ${a} ${wanted} role where I can keep building my skill.`
      ),
    !!job &&
      join(
        `${role} who has worked as ${clean(job.role)} at ${clean(job.company)}.`,
        `${g.does}.`,
        !!skills && `Works with ${skills}.`
      ),
  ].filter((x): x is string => !!x)
}

/** Changes the track or title. A summary they picked and never edited changes with it. */
export function retitle(cv: Cv, patch: Partial<Pick<Cv, 'track' | 'level'>>) {
  const next = { ...cv, ...patch }
  const at = summaryIdeas(cv).indexOf(cv.summary)
  const same = at < 0 ? undefined : summaryIdeas(next).slice(at, at + 1)[0]
  return same ? { ...patch, summary: same } : patch
}
