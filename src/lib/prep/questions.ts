import { type Track } from '@/lib/cv/types'

/** A question, what they are really asking, and points to start from. [Square brackets] are for the person to fill. */
export type Ask = { id: string; q: string; want: string; points: string }

const t = (id: string, q: string, want: string, ...points: string[]): Ask => ({
  id,
  q,
  want,
  points: points.join('\n'),
})

/** {project} is swapped for the name of their own project. */
export const TRACK_ASKS: Record<Track, [Ask, Ask, Ask]> = {
  'product-design': [
    t(
      'start',
      'How do you start a new design?',
      'They want to see that you think about people first, before colours.',
      'First: [who I ask or what I look at before I draw]',
      'Then: [how I try the idea, like a quick sketch]',
      'In {project}: [what I did first]'
    ),
    t(
      'easy',
      'How do you know a design is easy to use?',
      'They want to hear that you let real people try it.',
      'Who tried it: [who, and how many people]',
      'What I watched for: [where they got stuck]',
      'What I changed: [one real change]'
    ),
    t(
      'dislike',
      'What do you do when someone does not like your design?',
      'They want someone calm who asks questions, not someone who fights or agrees with everything.',
      'I ask: [what is not working for them, and for who]',
      'I show: [the reason for my choice, or another option]',
      'A time it happened: [what they said and what I did]'
    ),
  ],
  'web-development': [
    t(
      'built',
      'How did you build this website, step by step?',
      'They want to know you built it yourself and understand it.',
      'Started with: [the first page or part of {project}]',
      'Used: [the tools, and why]',
      'Hardest part: [what it was and how I solved it]'
    ),
    t(
      'phone',
      'How do you make sure a website works well on a phone?',
      'They want to hear that you test on a real phone, not only on a laptop.',
      'I build: [phone view first, or how I do it]',
      'I test on: [which phones or sizes]',
      'A problem I found: [what it was and the fix]'
    ),
    t(
      'broken',
      'A live page is broken. What do you do first?',
      'They want calm steps, and someone who tells people what is happening.',
      'First: [how I check what is wrong]',
      'Then: [who I tell, and how I undo or fix it]',
      'After: [how I stop it from happening again]'
    ),
  ],
  'data-analysis': [
    t(
      'clean',
      'How do you clean a messy sheet?',
      'They want to hear careful steps, and that you keep the first copy safe.',
      'First: [how I keep a copy of the original]',
      'I check for: [empty boxes, doubles, wrong dates]',
      'In {project}: [the mess I found and what I did]'
    ),
    t(
      'explain',
      'How do you explain a chart to someone who does not like numbers?',
      'They want plain words and one clear message.',
      'I start with: [the one thing they should know]',
      'I show: [the simplest chart, and why]',
      'From {project}: [the one line I would say]'
    ),
    t(
      'match',
      'Two numbers that should be the same are different. What do you do?',
      'They want someone who checks before guessing.',
      'I check: [where each number came from]',
      'I ask: [who owns the data]',
      'I say: [how I tell people until it is fixed]'
    ),
  ],
  cybersecurity: [
    t(
      'phish',
      'Someone clicked a link in a fake email. What do you do first?',
      'They want quick, calm steps, and no blaming.',
      'First: [how I keep the person and the computer safe]',
      'Then: [passwords, and who I report to]',
      'After: [what I write down, and how I teach the team]'
    ),
    t(
      'weak',
      'How do you check a network or system for weak spots?',
      'They want to hear that you get permission first, then follow steps.',
      'Before: [permission, and what I am allowed to check]',
      'I use: [the tools I used in {project}]',
      'I report: [what I found and how I explained the fix]'
    ),
    t(
      'staff',
      'How would you explain a risk to staff who are not technical?',
      'They want simple words that make people act.',
      'I would say: [the risk in one plain sentence]',
      'What it can cause: [a real life example]',
      'What to do: [one easy step for them]'
    ),
  ],
  'digital-marketing': [
    t(
      'week',
      'How would you plan one week of posts for us?',
      'They want proof that you looked at their page before you came.',
      'On your page I saw: [one real thing about their page]',
      'I would post: [2 or 3 ideas for the week]',
      'In {project}: [how I planned it]'
    ),
    t(
      'worked',
      'How do you know if a post worked?',
      'They want more than likes. Think of messages, clicks or sales.',
      'I look at: [replies, saves, clicks or messages]',
      'What I learned from {project}: [which post did best, and why]',
      'Next time: [what I would do more of]'
    ),
    t(
      'bad',
      'A post is getting bad comments. What do you do?',
      'They want someone calm who protects the brand.',
      'First: [how I check if the complaint is true]',
      'I reply: [how I would answer, in one line]',
      'I tell: [who I inform, and when]'
    ),
  ],
  'ai-automation': [
    t(
      'first',
      'Which task would you automate for us first, and why?',
      'They want you to ask how they work before you build.',
      'I would ask: [what they repeat every day]',
      'I would start with: [one small task]',
      'Like in {project}: [what it saved or made easier]'
    ),
    t(
      'stops',
      'What do you do when an automation stops working?',
      'They want someone who plans for things to break.',
      'I find out: [how I get told that it stopped]',
      'I check: [which step failed first]',
      'I add: [what I do so nothing gets lost]'
    ),
    t(
      'wrong',
      'How do you make sure answers from AI are correct?',
      'They want to hear that a person still checks.',
      'I test with: [real examples, and how many]',
      'I check: [what I never let it do alone]',
      'When it is wrong: [what I change]'
    ),
  ],
  'video-editing': [
    t(
      'cut',
      'How do you decide what to cut?',
      'They want to hear about the person watching, not only the software.',
      'I keep: [what the video must say]',
      'I cut: [slow parts, repeated words, long pauses]',
      'In {project}: [one part I took out, and why]'
    ),
    t(
      'three',
      'How do you keep people watching in the first 3 seconds?',
      'They want real ideas you have tried.',
      'I open with: [the best moment, a question or a big text]',
      'I add: [captions, sound or a quick cut]',
      'In {project}: [how it starts]'
    ),
    t(
      'changes',
      'A client asks for many changes. What do you do?',
      'They want someone patient who agrees things early.',
      'Before I start: [how I agree the style and number of changes]',
      'When they ask: [how I collect all the changes at once]',
      'If it is too much: [how I say it politely]'
    ),
  ],
}

export const ASK_THEM = {
  job: [
    'What would you want me to finish in my first month?',
    'Who would I work with, and how do you give feedback?',
    'When should I expect to hear from you after today?',
  ],
  client: [
    'When this is done, what would make you say it worked?',
    'Who gives the final yes, and how many changes do you expect?',
    'When do you need it, and how do you like to pay?',
  ],
}

type Step = { id: string; text: string; only?: 'job' | 'client' }

/** Two lists, because most of the work happens the day before. */
export const BEFORE: Step[] = [
  {
    id: 'b-read',
    text: 'Read the job post again and pick the 3 things they care about most',
    only: 'job',
  },
  {
    id: 'b-page',
    text: 'Look at their page or website and write down one thing you noticed',
  },
  { id: 'b-story', text: 'Say your best project story out loud two times' },
  {
    id: 'b-money',
    text: 'Write down your lowest price or pay, and the number you will say first',
  },
  {
    id: 'b-link',
    text: 'Open your portfolio link on another phone to be sure it works',
  },
  {
    id: 'b-time',
    text: 'Check the time, the place or the call link. If they are abroad, check it in Nigerian time',
  },
  {
    id: 'b-power',
    text: 'Charge your phone and laptop, buy data and plan for no light',
  },
  { id: 'b-wear', text: 'Choose what you will wear and get some sleep' },
]
export const DAY: Step[] = [
  {
    id: 'd-early',
    text: 'Join 10 minutes early. If it is in person, leave early for traffic',
  },
  {
    id: 'd-test',
    text: 'Test your sound and camera, and sit where the light is on your face',
  },
  { id: 'd-quiet', text: 'Find a quiet place and turn off your alerts' },
  {
    id: 'd-open',
    text: 'Open your portfolio and keep your points near you. Look, do not read',
  },
  {
    id: 'd-slow',
    text: 'Speak slowly. If you do not know, say so and say how you would find out',
  },
  { id: 'd-ask', text: 'Ask your questions before the end' },
  { id: 'd-thanks', text: 'Send a short thank you message the same day' },
  {
    id: 'd-track',
    text: 'Update your tracker with what they said and when they will reply',
  },
]
export const forWho = (list: Step[], who: 'job' | 'client') =>
  list.filter((s) => !s.only || s.only === who)
