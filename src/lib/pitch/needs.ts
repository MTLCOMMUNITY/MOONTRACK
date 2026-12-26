/**
 * What jobs usually ask for, and how to say it in plain words after "someone who can".
 * It is only used to read a job description. It never adds anything to someone's own story.
 */
export type Need = {
  id: string
  label: string
  can: string
  find: RegExp
  /** What counts as having done it, when that is said in other words. */
  shows?: RegExp
}

const n = (
  id: string,
  label: string,
  can: string,
  find: RegExp,
  shows?: RegExp
): Need => ({ id, label, can, find, shows })

/** The most specific come first, because they make the best opening line. */
export const NEEDS: Need[] = [
  // Design
  n(
    'mobile',
    'Phone app screens',
    'design clear phone screens',
    /\b(mobile (app|screen|design|ui)\w*|phone screens?|app (design|screens?)|ios|android app)\b/i
  ),
  n('landing', 'Landing pages', 'design landing pages', /\blanding pages?\b/i),
  n(
    'usability',
    'Testing with users',
    'test screens with real people',
    /\b(usability|user test\w*|test(ed|ing)? (it |them |the \w+ )?with (\w+ ){0,2}(friends|people|users)|tried (it|the flow))\b/i
  ),
  n(
    'research',
    'User research',
    'talk to users and learn what they need',
    /\b(user research|user interviews?|research with users)\b/i
  ),
  n('proto', 'Prototypes', 'make clickable prototypes', /\bprototyp\w*/i),
  n('wire', 'Wireframes', 'turn ideas into wireframes', /\bwire ?frames?\b/i),
  n(
    'system',
    'Design systems',
    'keep designs the same with a design system',
    /\bdesign systems?\b/i
  ),
  n('figma', 'Figma', 'design in Figma', /\bfigma\b/i),
  n(
    'webdesign',
    'Website design',
    'design websites',
    /\b(web(site)? design|design(ed|s|ing)? (a |the |our |my )?(\w+ )?websites?)\b/i
  ),
  // Web
  n(
    'booking',
    'Booking pages',
    'build pages where customers can book',
    /\bbook(ing|ings| a )\b/i
  ),
  n(
    'responsive',
    'Websites that work on phones',
    'build websites that work well on phones',
    /\b(responsive|mobile[- ]first|works? (well )?on phones?)\b/i
  ),
  n('wordpress', 'WordPress', 'build websites in WordPress', /\bwordpress\b/i),
  n('shopify', 'Shopify', 'set up a shop in Shopify', /\bshopify\b/i),
  n('react', 'React', 'build pages in React', /\breact(\.?js)?\b(?! native)/i),
  n(
    'js',
    'JavaScript',
    'build things in JavaScript',
    /\b(javascript|typescript)\b/i
  ),
  n(
    'html',
    'HTML and CSS',
    'build pages with HTML and CSS',
    /\b(html5?|css3?|tailwind)\b/i
  ),
  n('api', 'APIs', 'connect a website to APIs', /\bapis?\b/i),
  n(
    'git',
    'Git and GitHub',
    'keep code tidy on GitHub',
    /\b(git|github|gitlab)\b/i
  ),
  // Data
  n('dash', 'Dashboards', 'build clear dashboards', /\bdashboards?\b/i),
  n(
    'clean',
    'Cleaning data',
    'clean messy data',
    /\b(data[- ]clean\w*|clean(ed|ing)? (\w+ ){0,4}(data|sheets?|records))\b/i
  ),
  n(
    'reports',
    'Reports',
    'write clear reports',
    /\b(report(ing|s)?( writing)?|\d page report)\b/i
  ),
  n('powerbi', 'Power BI', 'work in Power BI', /\bpower ?bi\b/i),
  n('tableau', 'Tableau', 'work in Tableau', /\btableau\b/i),
  n('sql', 'SQL', 'pull data with SQL', /\b(my|postgre)?sql\b/i),
  n(
    'excel',
    'Excel or Google Sheets',
    'work well in Excel and Google Sheets',
    /\b(excel|google sheets?|spreadsheets?)\b/i
  ),
  n('python', 'Python', 'work with data in Python', /\bpython\b/i),
  // Security
  n(
    'phish',
    'Fake email checks',
    'help staff spot fake emails',
    /\b(phishing|fake emails?|security awareness)\b/i
  ),
  n(
    'network',
    'Network checks',
    'check a network for weak spots',
    /\b(network (security|scan\w*|check\w*|basics)|open ports|nmap|wireshark)\b/i
  ),
  n(
    'logs',
    'Checking logs',
    'read logs and report problems',
    /\b(siem|splunk|log (checking|review|monitoring|analysis)|monitor\w* logs|soc analyst)\b/i
  ),
  n(
    'risk',
    'Risk checks',
    'find risks and explain them simply',
    /\b(risk (check|assessment|analysis)s?|vulnerabilit(y|ies)( \w+)?)\b/i
  ),
  // Marketing
  n(
    'captions',
    'Captions and copy',
    'write captions people want to read',
    /\b(caption writing|write captions|captions? for (posts?|instagram)|copy ?writing|social (media )?copy|wrote (\w+ ){0,3}posts?)\b/i
  ),
  n(
    'content',
    'Content planning',
    'plan content every week',
    /\b(content (plan\w*|calendar|creat\w+|strategy)|(plan|create)\w* content|plan(ned|ning)? (and (wrote|write) )?(\d+ |\w+ )?(instagram |social )?posts?)\b/i
  ),
  n(
    'social',
    'Social media pages',
    'run social media pages',
    /\b(social media (manag\w+|pages?|accounts?|posts?|market\w+|strategy|calendar)|(manag|run|handl)\w* (\w+ ){0,3}(social media|instagram|tiktok|facebook|pages?)|posted (\w+ ){0,4}(instagram|tiktok|facebook))\b/i
  ),
  n(
    'ads',
    'Paid ads',
    'set up and watch paid ads',
    /\b((meta|google|facebook|paid|instagram) ads?|ad campaigns?|ppc)\b/i
  ),
  n('seo', 'SEO', 'help people find a website on Google', /\bseo\b/i),
  n(
    'emailm',
    'Email marketing',
    'write emails customers open',
    /\b(email marketing|newsletters?|mailchimp|klaviyo|(email|sms) and (email|sms) campaigns|email campaigns?)\b/i
  ),
  n(
    'analytics',
    'Checking results',
    'check what is working and explain it',
    /\b(google analytics|ga4|track(ing)? (results|performance)|analytics)\b/i
  ),
  n('canva', 'Canva', 'make clean designs in Canva', /\bcanva\b/i),
  // AI automation
  n(
    'chatbot',
    'Chatbots',
    'build a chatbot that answers customers',
    /\bchat ?bots?\b/i
  ),
  n(
    'flow',
    'Automations',
    'connect apps so tasks run by themselves',
    /\b(automat(e|ed|es|ion|ions|ing)|workflows?|makes? a flow|made a flow|zapier|n8n|make\.com)\b/i
  ),
  n(
    'prompt',
    'Prompt writing',
    'write prompts that give good answers',
    /\bprompt(s| writing| engineering)\b/i
  ),
  n('airtable', 'Airtable', 'keep records tidy in Airtable', /\bairtable\b/i),
  // Video
  n(
    'short',
    'Short videos',
    'edit short videos',
    /\b(short[- ]?form|short (\w+ )?videos?|reels?|shorts|tiktok videos?|\d+ second (\w+ )?videos?)\b/i
  ),
  n(
    'subs',
    'Captions on videos',
    'add clean captions to videos',
    /\b(subtitles?|captions, music|(with|no|add(ed|ing)?|clean|without) captions|video captions|captions and (sound|music))\b/i
  ),
  n(
    'sound',
    'Clean sound',
    'clean up sound',
    /\b(sound (design|clean\w*|editing)|clean sound|audio (clean\w*|editing))\b/i
  ),
  n(
    'colour',
    'Colour correction',
    'fix colour in videos',
    /\bcolou?r (correct\w*|grad\w*)\b/i
  ),
  n(
    'motion',
    'Motion graphics',
    'make motion graphics',
    /\b(motion graphics?|after effects)\b/i
  ),
  n('premiere', 'Premiere Pro', 'edit in Premiere Pro', /\bpremiere( pro)?\b/i),
  n('capcut', 'CapCut', 'edit in CapCut', /\bcapcut\b/i),
  n('davinci', 'DaVinci Resolve', 'edit in DaVinci Resolve', /\bdavinci\b/i),
  n(
    'video',
    'Video editing',
    'edit videos',
    /\b(video edit\w*|edit(ed|ing)? (\w+ ){0,5}videos?|video (\w+ ){0,2}editor)\b/i
  ),
  n(
    'qa',
    'Testing software',
    'test software and report what is broken',
    /\b(qa|quality assurance|software test\w*|manual test\w*|test cases?|bug reports?|test software)\b/i
  ),
  // The job itself. These only lead when the post says nothing more exact.
  n(
    'uiux',
    'Easy to use screens',
    'design screens that are easy to use',
    /\b((product|ui|ux|ui ?\/ ?ux|web|app) design(er|ers)?|design(ed)? (\w+ ){0,4}screens?)\b/i
  ),
  n(
    'website',
    'Building websites',
    'build websites',
    /\b((web|front ?-?end|full ?-?stack|software|wordpress) (develop\w+|engineer\w*)|buil(t|d|ds|ding) (\w+ ){0,4}(websites?|web pages?|web apps?))\b/i
  ),
  n(
    'graphic',
    'Graphic design',
    'make clean graphics',
    /\b(graphics? design(er)?|flyers?|posters?|brand(ing)? design)\b/i
  ),
  n(
    'data',
    'Working with data',
    'turn data into something people can use',
    /\b(data (analy\w+|entry|report\w*|consultant|scien\w+)|sales data|bi analyst)\b/i
  ),
  n(
    'secure',
    'Security checks',
    'check systems and report what is not safe',
    /\b(cyber ?-?security|information security|security (analyst|check\w*|reports?)|soc)\b/i
  ),
  n(
    'market',
    'Marketing online',
    'help people find and trust a business online',
    /\b(digital market\w+|online marketing|growth market\w+|market(er|ing) (assistant|associate|intern|executive|officer|specialist|coordinator)|marketing (operations|and))\b/i,
    /\b(posts?|captions?|ads?|campaigns?|instagram|newsletters?)\b/i
  ),
]

/** Tools say less than a skill does, so they only lead when nothing else fits. */
const TOOLS = new Set(
  'figma react js html api git powerbi tableau sql excel python canva airtable premiere capcut davinci wordpress shopify'.split(
    ' '
  )
)
const BROAD = new Set(
  'uiux website graphic data secure market video webdesign'.split(' ')
)
export const isTool = (x: Need) => TOOLS.has(x.id)
/** True for the job itself, such as "edit videos", when they also ask for something more exact. */
export const isBroad = (x: Need) => BROAD.has(x.id)

/** True when this text shows someone really did it. */
export const proves = (x: Need, text: string) => (x.shows ?? x.find).test(text)

export const findNeeds = (text: string): Need[] =>
  NEEDS.filter((x) => x.find.test(text))

/** "3+ years", when they ask for years. */
export function yearsAsked(text: string): number {
  const all = [
    ...text.matchAll(
      /\b(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?(?:\+\s*)?years?\b/gi
    ),
  ].map((m) => Number(m[1]))
  return all.length ? Math.max(...all.filter((x) => x < 20), 0) : 0
}
