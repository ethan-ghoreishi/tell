import type { Round } from '../domain/types';

// Pack 1: rounds first made for Tell 5, rewritten for Tell 6. See CONTENT.md
// before changing anything: never reuse an id for different content, and bump
// `v` when a step, its options or its meaning change.

const W = (page: string) => ({ name: `Wikipedia: ${page.replace(/_/g, ' ').replace(/%27/g, '’')}`, url: `https://en.wikipedia.org/wiki/${page}` });

export const PACK_1: Round[] = [
  {
    id: 'rats',
    v: 2,
    title: 'The rat bounty',
    topic: 'History',
    form: 'True story',
    hook: 'Hanoi, 1902: a simple plan to get rid of rats.',
    steps: [
      {
        kind: 'choose',
        id: 'next',
        setup:
          'Hanoi, 1902. The French colonial government had laid modern sewers under its quarter of the city, and rats had moved in. With plague spreading in Asia, the hunt was opened to everyone, at one cent a rat. To spare officials a pile of bodies, the proof was just the tail.',
        prompt: 'What did officials start to notice?',
        options: [
          { id: 'fewer', text: 'Fewer tails every week' },
          { id: 'cats', text: 'Cats disappearing from the streets' },
          { id: 'tailless', text: 'Rats running about without tails' },
          { id: 'ignored', text: 'Almost nobody claiming the money' },
        ],
        answer: 'tailless',
        reveal: 'Catchers were apparently cutting off the tails and letting the rats go, back into the sewers to breed more. Then officials found rats being raised on the edge of the city. The bounty was cancelled.',
      },
      {
        kind: 'choose',
        id: 'cobra',
        setup:
          'Hanoi’s rats are often told beside a more famous story. In British India, a bounty on dead cobras led people in Delhi to breed cobras, and when the bounty ended they let them all go. Economists named the “cobra effect” after it.',
        prompt: 'How well documented are the cobras?',
        options: [
          { id: 'records', text: 'They’re in the colonial records' },
          { id: 'none', text: 'No record of the breeding has been found' },
          { id: 'novel', text: 'They come from a Kipling story', reply: 'Kipling did write cobras, but not these.' },
        ],
        answer: 'none',
        reveal: 'The economist Horst Siebert coined the name in 2001, from an anecdote. Nobody has found a record of cobra breeders. Michael Vann, the historian who dug Hanoi’s rats out of the archives, has suggested naming the effect after them instead. That one can be proven.',
      },
    ],
    meets: [
      { idea: 'count', fares: 'holds', recap: 'A city paid for each rat’s tail. People cut off the tails, let the rats go, and bred more.', adds: 'Officials wanted fewer rats. They were buying tails.' },
      { idea: 'fits', fares: 'holds', recap: 'Everyone tells of the bounty on cobras that filled Delhi with cobras. Nobody has found a record of it.', adds: 'The cobras are the famous version. The rats are the one with paperwork.' },
    ],
    claims: [
      { text: 'In 1902 Hanoi paid one cent per rat, with the tail as proof; tailless rats were seen, as catchers allegedly released rats to breed; rat breeding was found on the city’s outskirts; the bounty was cancelled.', status: 'established', sources: [W('Great_Hanoi_Rat_Massacre'), { name: 'Freakonomics: The Cobra Effect (with Michael Vann)', url: 'https://freakonomics.com/podcast/the-cobra-effect-2/' }] },
      { text: 'The “cobra effect” was coined by Horst Siebert in 2001 from an anecdote about the British Raj; no documentation of the breeding has been found.', status: 'tradition', sources: [W('Perverse_incentive')] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'night-sky',
    v: 2,
    title: 'Why is the night dark?',
    topic: 'Science',
    form: 'Puzzle',
    hook: 'A question a child could ask, which took astronomers centuries.',
    steps: [
      {
        kind: 'choose',
        id: 'why',
        setup:
          'Suppose space goes on for ever, has always existed, and is scattered evenly with stars. Then whichever way you look, your line of sight should end, sooner or later, on a star. The whole sky should blaze like the Sun.\n\nIt doesn’t.',
        prompt: 'So why is the night sky dark?',
        options: [
          { id: 'far', text: 'Faraway stars are too faint to see', reply: 'Each distant star is fainter, but the farther you look, the more of them there are. In an endless, evenly filled universe the two cancel exactly.' },
          { id: 'dust', text: 'Dust between the stars blocks the light', reply: 'Dust soaking up that much starlight would heat up until it glowed as brightly as the stars.' },
          { id: 'age', text: 'The universe hasn’t always existed' },
          { id: 'thin', text: 'The stars are spread too thinly', reply: 'Spreading them out only moves the wall of stars farther away. In an endless universe, every line of sight still ends on one.' },
        ],
        answer: 'age',
        reveal:
          'Light takes time to travel, and the universe is about 13.8 billion years old. We can only see stars whose light has had time to get here, so most lines of sight run out before they meet one. The expansion of space stretches and dims the oldest light as well.\n\nAnyone who has looked up at night has seen a sign that the universe had a beginning.',
      },
      {
        kind: 'choose',
        id: 'who',
        setup: 'An early version of this answer came in 1848, from someone who wasn’t an astronomer at all.',
        prompt: 'Who?',
        options: [
          { id: 'poe', text: 'Edgar Allan Poe' },
          { id: 'darwin', text: 'Charles Darwin' },
          { id: 'lovelace', text: 'Ada Lovelace' },
          { id: 'verne', text: 'Jules Verne' },
        ],
        answer: 'poe',
        reveal:
          'In *Eureka*, a long prose poem about the universe, Poe suggested the dark gaps made sense if the background were so far away “that no ray from it has yet been able to reach us at all.” He offered it as a possibility. Lord Kelvin worked it out with numbers in 1901.',
      },
    ],
    meets: [
      { idea: 'nothing', fares: 'holds', recap: 'A sky full of stars ought to blaze all night. The dark between them is a sign that the universe had a beginning.', adds: 'Nobody had to find anything new. The evidence was the missing light.' },
      { idea: 'assume', fares: 'holds', recap: 'An endless universe that had always been there would have no dark nights. It’s the “always” that has to go.', adds: 'The dark only became a puzzle once someone said out loud what they were taking for granted.' },
    ],
    claims: [
      { text: 'In an endless, unchanging universe evenly filled with stars, every line of sight would end on a star (Olbers’ paradox). Distance alone doesn’t resolve it, and absorbing dust would heat up and glow.', status: 'established', sources: [W('Olbers%27_paradox')] },
      { text: 'The universe is about 13.8 billion years old.', status: 'established', sources: [{ name: 'NASA: WMAP mission overview', url: 'https://science.nasa.gov/mission/wmap/wmap-overview/' }] },
      { text: 'Poe’s *Eureka* (1848) suggested the background was so distant that its light had not yet reached us.', status: 'established', sources: [{ name: 'Wikisource: Eureka: A Prose Poem', url: 'https://en.wikisource.org/wiki/Eureka:_A_Prose_Poem' }] },
      { text: 'Edward Harrison credits Lord Kelvin (1901) with the first satisfactory resolution; Poe anticipated it qualitatively.', status: 'interpretation', sources: [W('Olbers%27_paradox')] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'windows',
    v: 2,
    title: 'The blank windows',
    topic: 'History',
    form: 'True story',
    hook: 'Bricked-up windows on old houses, and the stories told about them.',
    steps: [
      {
        kind: 'choose',
        id: 'why',
        setup: 'Walk down an older street in Britain and now and then you’ll see a window filled in with brick. Between 1696 and 1851, houses there paid more tax the more windows they had, and some owners blocked a few to pay less.',
        prompt: 'So a blank window on an old house is the mark of a tax dodge?',
        options: [
          { id: 'yes', text: 'Yes, nearly always' },
          { id: 'some', text: 'Sometimes; some were never windows at all' },
          { id: 'no', text: 'No, the dodge is a legend' },
        ],
        answer: 'some',
        reveal:
          'People did block windows, sometimes only while the assessor was due. But builders had long put in false ones as well, to keep the front of a house symmetrical when there was a chimney or a staircase behind. From the street, the two can look just the same.',
      },
      {
        kind: 'choose',
        id: 'phrase',
        setup: 'The tax is often said to have given English a phrase: “daylight robbery”, for the daylight it stole from people’s homes.',
        prompt: 'Does that hold up?',
        options: [
          { id: 'yes', text: 'Yes, it starts with the tax' },
          { id: 'no', text: 'No, nothing connects them' },
          { id: 'reverse', text: 'It’s the other way round: the tax was named after the phrase' },
        ],
        answer: 'no',
        reveal:
          'The phrase is in print from the early 1800s, first for robberies done by day, then for any brazen swindle. None of the early uses mentions windows, and no scholar has found a link. It probably means just what it says: a robbery so bold it’s done in broad daylight.',
      },
    ],
    meets: [
      { idea: 'count', fares: 'holds', recap: 'A tax rose with the number of windows on a house. People bricked windows up.', adds: 'The tax was meant to find the rich. It found the windows.' },
      { idea: 'fits', fares: 'holds', recap: '“Daylight robbery” is said to come from a tax on windows. No early use of the phrase mentions one.', adds: 'It’s a neat origin for a phrase that never needed one.' },
    ],
    claims: [
      { text: 'A window tax applied in England and Wales from 1696 and was repealed in 1851; some householders bricked up windows to pay less.', status: 'established', sources: [W('Window_tax'), { name: 'World Wide Words: Daylight robbery', url: 'https://www.worldwidewords.org/qa/qa-day1.htm' }] },
      { text: 'Some blind windows were architectural, for symmetry, and have nothing to do with the tax.', status: 'established', sources: [W('Window_tax')] },
      { text: '“Daylight robbery” is in print from the early 1800s (literally in 1804; for swindles by 1828); no early use mentions windows, and there is no scholarly support for a link to the window tax.', status: 'established', sources: [{ name: 'The Phrase Finder: Daylight robbery', url: 'https://www.phrases.org.uk/meanings/daylight-robbery.html' }, { name: 'Word Histories: Daylight robbery', url: 'https://wordhistories.net/2022/10/11/daylight-robbery/' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'silence',
    v: 2,
    title: 'Four and a half minutes',
    topic: 'Art',
    form: 'Try it',
    hook: 'A piece of music you can perform right now.',
    steps: [
      {
        kind: 'listen',
        id: 'listen',
        setup: 'This piece lasts just over four and a half minutes, and you’re the audience. Put the phone where you can reach it and say nothing. Stop whenever you like.',
        prompt: 'Tap each time you hear something.',
        reveal:
          'That was John Cage’s *4′33″*, or the start of it. At its first performance, in a wooden hall in the woods near Woodstock in August 1952, the pianist David Tudor sat down, closed the keyboard lid, and played nothing for three movements.\n\nCage remembered wind in the first, rain on the roof in the second, and in the third the audience itself, talking or walking out. “There’s no such thing as silence,” he said.',
      },
      {
        kind: 'choose',
        id: 'chamber',
        setup: 'Not long before, Cage had stood in an anechoic chamber at Harvard, a room built to swallow every sound.',
        prompt: 'What did he hear in there?',
        options: [
          { id: 'none', text: 'Nothing, for the first time in his life' },
          { id: 'two', text: 'Two sounds, one high and one low' },
          { id: 'hum', text: 'The hum of the building’s power supply' },
        ],
        answer: 'two',
        reveal: 'The engineer told him, Cage wrote, that the high one was his nervous system and the low one his blood going round. The explanation is the engineer’s, as Cage reported it. What Cage took from it was his own: “Until I die there will be sounds.”',
      },
      {
        kind: 'choose',
        id: 'music',
        prompt: 'So is it music?',
        options: [
          { id: 'yes', text: 'Yes: it makes the room the music' },
          { id: 'no', text: 'No: somebody has to mean the sounds' },
          { id: 'question', text: 'It’s a question about music, set for piano' },
        ],
        reveal: 'It’s still argued over. Cage called it his most important work, more than once. Its score tells the players not to play, so whatever you heard just now was, by its own rules, a performance nobody else will ever hear.',
      },
    ],
    meets: [{ idea: 'nothing', fares: 'holds', recap: 'A pianist played nothing for four and a half minutes. The audience heard wind, rain and themselves.', adds: 'With the music taken away, what was left turned out to be everything else.', yours: 'music' }],
    claims: [
      { text: '*4′33″* was first performed by David Tudor on 29 August 1952 at the Maverick Concert Hall, Woodstock, New York, marking its movements with the keyboard lid.', status: 'established', sources: [W('4%E2%80%B233%E2%80%B3')] },
      { text: 'Cage’s account of the premiere (wind, rain, the audience talking or walking out) and “There’s no such thing as silence”.', status: 'established', sources: [W('4%E2%80%B233%E2%80%B3')] },
      { text: 'Cage’s account of the Harvard anechoic chamber (two sounds; nervous system and blood) and “Until I die there will be sounds”. The engineer’s explanation is as Cage reported it.', status: 'established', sources: [W('4%E2%80%B233%E2%80%B3')] },
      { text: 'Cage repeatedly called *4′33″* his most important work.', status: 'established', sources: [W('4%E2%80%B233%E2%80%B3')] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'ship',
    v: 2,
    title: 'The ship that was rebuilt',
    topic: 'Philosophy',
    form: 'Thought experiment',
    hook: 'Replace every plank of a famous ship. Then build another from the old ones.',
    steps: [
      {
        kind: 'choose',
        id: 'same',
        setup:
          'Plutarch tells of the ship Theseus sailed home from Crete. The Athenians kept it for centuries, taking out rotten timbers and putting in sound ones, until philosophers were using it in their arguments about things that change.',
        prompt: 'Once every plank has been replaced, is it still Theseus’s ship?',
        options: [
          { id: 'yes', text: 'Yes: it was only ever repaired' },
          { id: 'no', text: 'No: nothing Theseus sailed is left' },
        ],
        reveal: 'Both answers have had serious defenders, and both get into trouble. If it stopped being his ship, at which plank did that happen? And if it never did, the next question is for you.',
      },
      {
        kind: 'choose',
        id: 'two',
        setup: 'In 1655 Thomas Hobbes added a twist. Suppose someone had kept every old plank as it came out, and later put them back together just as they were. Now there are two ships.',
        prompt: 'Which one is Theseus’s?',
        options: [
          { id: 'harbour', text: 'The repaired ship in the harbour' },
          { id: 'planks', text: 'The one rebuilt from the old planks' },
          { id: 'both', text: 'Both, in different ways' },
          { id: 'neither', text: 'Neither, any more' },
        ],
        reveal: 'There’s no agreed answer after nearly four hundred years. What people have done is notice what each reply is counting.',
        views: [
          { who: 'The ship in the harbour', view: 'It never went away. It was repaired, sailed and looked after the whole time.' },
          { who: 'The ship from the planks', view: 'It is, timber for timber, the thing Theseus stood on.' },
          { who: 'Both', view: '“The same” is being asked to do two jobs, and here the jobs come apart.' },
        ],
      },
    ],
    meets: [{ idea: 'same', fares: 'holds', recap: 'One ship has had every plank replaced. Another is built from the old planks. Both can claim to be the original.', adds: 'One is the same wood, the other the same ship all along. Until Hobbes, nobody had to choose.', yours: 'two' }],
    claims: [
      { text: 'Plutarch’s *Life of Theseus* (23.1): the Athenians preserved Theseus’s galley, replacing old timbers, so it became a standing illustration for the philosophers in the question of growth.', status: 'established', sources: [{ name: 'Plutarch, Life of Theseus (Loeb translation, LacusCurtius)', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/Theseus*.html' }] },
      { text: 'Hobbes added the version in which the old planks are reassembled into a second ship, in *De Corpore* (1655).', status: 'established', sources: [W('Ship_of_Theseus'), { name: 'Stanford Encyclopedia of Philosophy: Relative Identity', url: 'https://plato.stanford.edu/entries/identity-relative/' }] },
      { text: 'The three replies are standard positions in the philosophy of identity, in Tell’s own words.', status: 'interpretation', sources: [{ name: 'Stanford Encyclopedia of Philosophy: Material Constitution', url: 'https://plato.stanford.edu/entries/material-constitution/' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'doors',
    v: 2,
    title: 'Two hosts, three doors',
    topic: 'Reasoning',
    form: 'Puzzle',
    hook: 'The famous game show puzzle, and the version where the famous answer is wrong.',
    steps: [
      {
        kind: 'choose',
        id: 'switch',
        setup:
          'Three closed doors: a car behind one, a goat behind each of the others. You pick door 1.\n\nThe host knows where the car is, and always opens another door to show a goat. He opens door 3. Goat. He offers you door 2 instead.',
        prompt: 'Stick or switch?',
        options: [
          { id: 'stick', text: 'Stick with door 1' },
          { id: 'switch', text: 'Switch to door 2' },
          { id: 'same', text: 'It makes no difference', reply: 'Two doors, one car: it feels like evens. But the host wasn’t opening a door at random.' },
        ],
        answer: 'switch',
        reveal:
          'Switching wins two times in three. Your door had a one-in-three chance, and the host’s move doesn’t change that, because he could always find a goat to show you. The other two-thirds lands on door 2.\n\nWhen Marilyn vos Savant said so in a magazine in 1990, about ten thousand people wrote in. Most said she was wrong. She wasn’t.',
      },
      {
        kind: 'choose',
        id: 'fall',
        setup: 'Next week, a new host. This one has no idea where the car is. You pick door 1. He trips, knocks door 3 open by accident, and there’s a goat.',
        prompt: 'Stick or switch?',
        options: [
          { id: 'stick', text: 'Stick' },
          { id: 'switch', text: 'Switch', reply: 'You can see exactly what you saw last week. It doesn’t mean what it meant last week.' },
          { id: 'same', text: 'It makes no difference' },
        ],
        answer: 'same',
        reveal: 'Now it really is evens. A host who might have shown you the car, and happened not to, tells you less than one who never could have. Same doors, same goat, different odds. The statistician Jeffrey Rosenthal calls it “Monty Fall”.',
      },
    ],
    meets: [{ idea: 'reach', fares: 'holds', recap: 'A game show host shows you a goat. If he knew where the car was, switch. If he opened the door by accident, it makes no difference.', adds: 'You see the same goat both times. Only how it got in front of you has changed.' }],
    claims: [
      { text: 'The problem was posed by Steve Selvin in 1975; vos Savant’s 1990 *Parade* answer drew about 10,000 letters, most saying she was wrong.', status: 'established', sources: [W('Monty_Hall_problem')] },
      { text: 'If a door is opened at random and happens to hide a goat, sticking and switching each win with probability 1/2.', status: 'established', sources: [{ name: 'Jeffrey S. Rosenthal, Monty Hall, Monty Fall, Monty Crawl (Math Horizons, 2008)', url: 'https://www.probability.ca/jeff/writing/montyfall.pdf' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'north',
    v: 2,
    title: 'An ant on your north leg',
    topic: 'Language',
    form: 'True story',
    hook: 'A word Captain Cook’s crew wrote down, and a language that does without left and right.',
    steps: [
      {
        kind: 'choose',
        id: 'word',
        setup:
          'In 1770, with the *Endeavour* beached for repairs in what is now north Queensland, the naturalist Joseph Banks asked the local people, speakers of Guugu Yimithirr, about a large animal that bounded on its hind legs. He wrote down “kanguru”.',
        prompt: 'It’s often said the word really meant “I don’t understand you”. Did it?',
        options: [
          { id: 'yes', text: 'Yes, it was a misunderstanding' },
          { id: 'no', text: 'No, it named a kind of kangaroo' },
          { id: 'unknown', text: 'The language is lost, so no one can tell' },
        ],
        answer: 'no',
        reveal: 'In 1972 the anthropologist John Haviland, working with Guugu Yimithirr speakers, confirmed that *gangurru* names a large kind of kangaroo. Banks had heard perfectly well. Someone had already tried to kill off the misunderstanding story in 1898.',
      },
      {
        kind: 'choose',
        id: 'leg',
        setup: 'Linguists know Guugu Yimithirr for something else. Its speakers don’t usually say that things are to the left or right, in front or behind.',
        prompt: 'So how might one of them warn you about an ant by your foot?',
        options: [
          { id: 'north', text: '“There’s an ant just north of your foot”' },
          { id: 'near', text: '“There’s an ant by the foot nearer me”' },
          { id: 'river', text: '“There’s an ant by your river-side foot”', reply: 'Some languages do steer by rivers, or by uphill and downhill. Not this one.' },
        ],
        answer: 'north',
        reveal: 'By compass, even indoors. Something left in a house is “on the southern edge of the western table”. Children in communities like this start using the directions from about the age of two.\n\nSpeakers keep track of which way they’re facing with remarkable accuracy. How much of that is the language’s doing, and how much a life lived outdoors, is still argued over.',
      },
    ],
    meets: [
      { idea: 'local', fares: 'holds', recap: 'Speakers of one Australian language don’t say left or right. They say north, south, east and west, even at the table.', adds: 'Left and right go wherever you go. These speakers’ directions stay where they are.' },
      { idea: 'fits', fares: 'holds', recap: '“Kangaroo” is said to mean “I don’t understand you”. It’s the name of a kangaroo.', adds: 'It was corrected in print in 1898. The joke carried on without noticing.' },
    ],
    claims: [
      { text: 'Banks recorded the word as “kanguru” in 1770; it derives from Guugu Yimithirr *gangurru*. The “I don’t know” story is a myth: Roth tried to correct it in 1898, and Haviland confirmed *gangurru* in 1972.', status: 'established', sources: [W('Kangaroo'), { name: 'Macquarie Dictionary: The origin of kangaroo', url: 'https://www.macquariedictionary.com.au/the-origin-of-kangaroo-getting-to-the-bottom-of-an-australian-furphy/' }] },
      { text: 'Guugu Yimithirr describes position with cardinal directions rather than left/right or front/behind (how strictly is disputed); speakers keep a precise sense of direction; children in such communities use them from as early as two.', status: 'established', sources: [{ name: 'Guy Deutscher, “Does Your Language Shape How You Think?”, New York Times Magazine, 2010', url: 'https://www.nytimes.com/2010/08/29/magazine/29language-t.html' }, W('Guugu_Yimithirr_language')] },
      { text: 'How far language shapes thought (linguistic relativity) is still debated.', status: 'disputed', sources: [W('Linguistic_relativity')] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'fair',
    v: 2,
    title: 'The fair split',
    topic: 'Culture',
    form: 'Try it',
    hook: 'Ten coins, two strangers, one offer. Take it or leave it.',
    steps: [
      {
        kind: 'choose',
        id: 'accept',
        setup:
          'A stranger has been given ten coins and told to offer you a share. If you accept, you both keep your shares. If you refuse, neither of you gets anything. You’ll never meet.\n\nThey offer you one coin, and keep nine.',
        prompt: 'Accept or refuse?',
        options: [
          { id: 'accept', text: 'Accept' },
          { id: 'reject', text: 'Refuse' },
        ],
        reveal: 'Economists call this the Ultimatum Game. In experiments in industrialised countries, offers under a fifth of the money are refused about half the time. People pay to turn down what feels unfair.',
      },
      {
        kind: 'estimate',
        id: 'offer',
        prompt: 'Now the other side. What share do people usually offer?',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        answer: 44,
        reveal: 'About 44% on average, and an even split is the most common offer. For years that was taken as a fact about people.',
      },
      {
        kind: 'choose',
        id: 'gift',
        setup: 'Then a team of anthropologists and economists played it in fifteen small societies. Average offers ran from 26% among the Machiguenga of Peru, who almost never refused anything, to 58% among the whale hunters of Lamalera in Indonesia.',
        prompt: 'Among the Au and Gnau of Papua New Guinea, what was odd?',
        options: [
          { id: 'never', text: 'Nobody would make an offer at all' },
          { id: 'generous', text: 'People often refused offers of more than half' },
          { id: 'even', text: 'Everyone split it exactly in two' },
        ],
        answer: 'generous',
        reveal:
          'Very generous offers were refused about as often as mean ones. The researchers connected it to gift-giving there, where accepting a gift, even an unasked-for one, commits you to repay it. Free money would not have been free.',
      },
    ],
    meets: [{ idea: 'local', fares: 'holds', recap: 'Strangers splitting money offer nearly half, until you play it in other places. In one, people turned down offers for being too generous.', adds: 'The “natural” offer was natural to the kind of place where it was first measured.', yours: 'accept' }],
    claims: [
      { text: 'In industrial societies mean offers are typically close to 44%, the most common offer is 50%, and offers below 20% are rejected with probability 0.4 to 0.6.', status: 'established', sources: [{ name: 'Henrich et al., “In Search of Homo Economicus”, American Economic Review 2001', url: 'https://doi.org/10.1257/aer.91.2.73' }] },
      { text: 'Across 15 small-scale societies mean offers ranged from 26% (Machiguenga, who rejected only one offer) to 58% (Lamalera); the Au and Gnau rejected unfair and hyper-fair offers with nearly equal frequency.', status: 'established', sources: [{ name: 'Henrich et al. 2001 (open copy)', url: 'https://econwpa.ub.uni-muenchen.de/econ-wp/mic/papers/0305/0305009.pdf' }] },
      { text: 'The researchers attribute the Au and Gnau pattern to gift-giving customs, where accepting a gift commits one to reciprocate.', status: 'interpretation', sources: [{ name: 'Henrich et al. 2001 (open copy)', url: 'https://econwpa.ub.uni-muenchen.de/econ-wp/mic/papers/0305/0305009.pdf' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'pasture',
    v: 2,
    title: 'The shared pasture',
    topic: 'Economics',
    form: 'True story',
    hook: 'A mountain meadow that everyone can use. What keeps it from ruin?',
    steps: [
      {
        kind: 'choose',
        id: 'fate',
        setup: 'A village shares a high summer pasture. Whoever sends up one more cow gets all the good of it, while the cost of the eaten-down grass is shared by everyone.',
        prompt: 'Left to the villagers, what becomes of the pasture?',
        options: [
          { id: 'ruin', text: 'It’s grazed until it’s ruined' },
          { id: 'divide', text: 'It ends up split into private plots' },
          { id: 'rules', text: 'They make rules, and keep them' },
        ],
        reveal:
          'In 1968 the ecologist Garrett Hardin argued, in a famous essay, that ruin was the only ending: shared things needed private owners or control from above. He had reasoned it out. The political scientist Elinor Ostrom went and looked, at forests, irrigation canals and mountain meadows, and found many that had been shared for centuries. In 2009 she won the Nobel prize in economics for it.',
      },
      {
        kind: 'choose',
        id: 'rule',
        setup: 'One of her cases was Törbel, high in the Swiss Alps, where a rule written down in 1517 limits how many cows a family may send up to the alp.',
        prompt: 'What was the limit?',
        options: [
          { id: 'one', text: 'One cow for each child' },
          { id: 'winter', text: 'As many as the family could feed over the winter' },
          { id: 'lot', text: 'A number drawn by lot each spring' },
          { id: 'land', text: 'One cow for every field owned in the valley' },
        ],
        answer: 'winter',
        reveal:
          'No one could send up more cows than they could feed all winter. So nobody could buy cows in June, fatten them on the common grass and sell them in September.\n\nThirty years after his essay, Hardin wrote that its weightiest mistake was leaving out one word. He should have said the tragedy of the *unmanaged* commons.',
      },
    ],
    meets: [
      {
        idea: 'count',
        fares: 'bends',
        recap: 'A village let each family graze as many cows as it could feed over the winter. The shared meadow lasted for centuries.',
        adds: 'It lasts longer when the people being counted do the counting.',
        ask: {
          prompt: 'A rule built on a count went wrong in one of these and lasted for centuries in the other. What might have made the difference?',
          options: [
            { id: 'strict', text: 'The one that lasted had harsher punishments', reply: 'Ostrom found rather the opposite: in the long-lived cases, first offences were usually punished lightly.' },
            { id: 'own', text: 'The one that lasted was made and watched by the people it bound' },
            { id: 'simple', text: 'The one that lasted was too simple to get round', reply: 'Both were simple. Anyone can count.' },
          ],
          answer: 'own',
          reveal: 'That was Ostrom’s reading of the long survivors: the people who lived under the rules had a say in them, and kept an eye on each other. A village notices a family with too many cows. A distant office sees only what it’s handed.',
        },
      },
      { idea: 'fence', fares: 'holds', recap: 'A village let each family graze as many cows as it could feed over the winter. It sounds an odd thing to go by.', adds: 'It looks arbitrary, until you think of someone buying cows in June.' },
    ],
    claims: [
      { text: 'Hardin’s “The Tragedy of the Commons” (*Science*, 1968) argued that open-access resources are overused, with privatisation or regulation as remedies. In 1998 he wrote that “the weightiest mistake” was omitting the adjective “unmanaged”.', status: 'established', sources: [{ name: 'Hardin, The Tragedy of the Commons, Science 1968', url: 'https://doi.org/10.1126/science.162.3859.1243' }, { name: 'Hardin, Extensions of “The Tragedy of the Commons” (1998)', url: 'https://garretthardinsociety.org/articles/art_extension_tragedy_commons.html' }] },
      { text: 'Elinor Ostrom won the 2009 economics prize “for her analysis of economic governance, especially the commons”; her work drew on communities including Swiss mountain villages. Her design principles for long-lasting commons include collective choice, monitoring by the users, and graduated sanctions.', status: 'established', sources: [W('Elinor_Ostrom')] },
      { text: 'A Törbel regulation enacted or restated in 1517 said no one could send more cows to the alp than they could feed over the winter (Netting, *Balancing on an Alp*, 1981; discussed in Ostrom, *Governing the Commons*, 1990).', status: 'established', sources: [{ name: 'Springer: chapter citing Netting on Törbel’s 1517 rule', url: 'https://doi.org/10.1007/978-3-030-16361-7_4' }, { name: 'Landolt and Haller, Alpine common property institutions under change (Digital Library of the Commons)', url: 'https://dlc.dlib.indiana.edu/dlcrest/api/core/bitstreams/a496d980-71f3-4874-af24-cb357fa21b95/content' }] },
      { text: 'That the rule stops people grazing cows bought only for the summer is Tell’s reading of how it works.', status: 'interpretation', sources: [{ name: 'Landolt and Haller, Alpine common property institutions under change (Digital Library of the Commons)', url: 'https://dlc.dlib.indiana.edu/dlcrest/api/core/bitstreams/a496d980-71f3-4874-af24-cb357fa21b95/content' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'vermeer',
    v: 2,
    title: 'The perfect Vermeer',
    topic: 'Art',
    form: 'True story',
    hook: 'A masterpiece, a museum, and a painter with something to prove.',
    steps: [
      {
        kind: 'choose',
        id: 'defence',
        setup:
          'In 1937 a newly found painting, *The Supper at Emmaus*, was hailed by the great authority on Dutch art as “the masterpiece of Johannes Vermeer of Delft”, and a Rotterdam museum bought it.\n\nIn May 1945 another “Vermeer” turned up in Hermann Göring’s collection. The man who had sold it, the painter Han van Meegeren, was arrested for collaborating with the enemy.',
        prompt: 'What was his defence?',
        options: [
          { id: 'forced', text: 'He had been forced to sell it' },
          { id: 'fake', text: 'It was worthless: he had painted it himself' },
          { id: 'saved', text: 'He had traded it for stolen Dutch paintings' },
        ],
        answer: 'fake',
        reveal: 'He had painted it himself, he said, and *The Supper at Emmaus* too, and several more. Selling Göring a fake was fraud, and fraud was a good deal better than treason. Hardly anyone believed him.',
      },
      {
        kind: 'choose',
        id: 'proof',
        prompt: 'How did he show it?',
        options: [
          { id: 'receipts', text: 'With receipts for the old canvases he’d used' },
          { id: 'paint', text: 'By painting another one in front of witnesses' },
          { id: 'signature', text: 'By pointing out his own signature under the paint' },
        ],
        answer: 'paint',
        reveal: 'In custody, watched by reporters and court witnesses, he painted one more “Vermeer”. A commission of experts then found a modern plastic resin in the paint of the others. In 1947 he was sentenced to a year in prison for forgery and fraud. He died before serving it.',
      },
      {
        kind: 'choose',
        id: 'worse',
        setup: '*The Supper at Emmaus* had drawn crowds and moved critics. When it was exposed, nothing on the canvas changed.',
        prompt: 'Did it become a worse painting?',
        options: [
          { id: 'yes', text: 'Yes: part of it was that Vermeer did it' },
          { id: 'no', text: 'No: it’s exactly the painting it was' },
          { id: 'never', text: 'It was never that good' },
        ],
        reveal: 'Philosophers have argued every side.',
        views: [
          { who: 'Alfred Lessing, 1965', view: 'If it looks the same, it can make no aesthetic difference. Whatever is wrong with a forgery isn’t in the picture.' },
          { who: 'Denis Dutton, 1979', view: 'A work of art is also something someone achieved. A forgery lies about what was achieved.' },
          { who: 'The critics of 1937', view: 'Few had voiced a doubt. The great authority had spoken, and expectation did a good deal of the seeing.' },
        ],
      },
    ],
    meets: [{ idea: 'same', fares: 'holds', recap: 'A painting loved as a Vermeer turned out to be a forgery. Nothing on the canvas had changed.', adds: 'The same paint, with a different past. It depends which of the two was being admired.', yours: 'worse' }],
    claims: [
      { text: 'Abraham Bredius praised *The Supper at Emmaus* in 1937 as “the masterpiece of Johannes Vermeer of Delft”; it went to Museum Boijmans in Rotterdam. Van Meegeren was arrested in May 1945 for collaboration over a painting sold to Göring.', status: 'established', sources: [{ name: 'Essential Vermeer: Han van Meegeren', url: 'https://www.essentialvermeer.com/misc/van_meegeren.html' }, W('Han_van_Meegeren')] },
      { text: 'He painted *Jesus among the Doctors* between July and December 1945, watched by reporters and court-appointed witnesses; a commission led by Paul Coremans found Bakelite-type resins in the paint; he was convicted of forgery and fraud in November 1947, sentenced to one year, and died on 30 December 1947.', status: 'established', sources: [W('Han_van_Meegeren')] },
      { text: 'Lessing held that it can make no aesthetic difference whether a work is forged; Dutton argued that every work of art involves performance, and a forgery misrepresents achievement.', status: 'interpretation', sources: [{ name: 'Denis Dutton, “Artistic Crimes” (1979)', url: 'https://www.filosoficas.unam.mx/docs/556/files/Dutton-Artistic%20Crimes.pdf' }] },
      { text: 'Few doubts were raised at the time because Bredius’s opinion was taken as gospel.', status: 'interpretation', sources: [{ name: 'Essential Vermeer: Han van Meegeren', url: 'https://www.essentialvermeer.com/misc/van_meegeren.html' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'quotes',
    v: 2,
    title: 'Who really said it?',
    topic: 'Language',
    form: 'True or not?',
    hook: 'Five famous sayings. Which of them hold up?',
    steps: [
      {
        kind: 'quickfire',
        id: 'calls',
        prompt: 'For each one: does it hold up?',
        labels: ['Holds up', 'Doesn’t'],
        items: [
          { id: 'cake', text: '“Let them eat cake”: Marie Antoinette, about the hungry poor of Paris.', answer: 1, note: 'Rousseau had “a great princess” say it in pages written around 1765, when Marie Antoinette was nine and living in Austria. It was pinned on her half a century after her death.' },
          { id: 'delphi', text: '“Know thyself” was inscribed at the temple of Apollo at Delphi.', answer: 0, note: 'The traveller Pausanias saw it there in the 2nd century, beside “Nothing in excess”.' },
          { id: 'crisis', text: 'The Chinese word for “crisis” is made of “danger” and “opportunity”.', answer: 1, note: 'The first half, *wēi*, does mean danger. The second, *jī*, here means something like a crucial point, the moment when things turn. It’s only “opportunity” in other words.' },
          { id: 'gandhi', text: '“Be the change you wish to see in the world”: Gandhi.', answer: 1, note: 'No record of him saying it. The nearest is from 1913: “If we could change ourselves, the tendencies in the world would also change.” The snappy one appears in the 1970s.' },
          { id: 'ikigai', text: 'The four overlapping circles of “ikigai” (what you love, what you’re good at, what the world needs, what you can be paid for) are a traditional Japanese model.', answer: 1, note: 'In 2014 a blogger put the Japanese word into the middle of an existing diagram about purpose. The word is Japanese. The circles aren’t.' },
        ],
        reveal: 'One of the five holds up as told. Under each of the others there’s a real line, a real word or a real idea, a little less quotable than the version that travelled.',
      },
    ],
    meets: [{ idea: 'fits', fares: 'holds', recap: 'Of five sayings everyone knows, four fell apart when someone looked them up.', adds: 'A famous name makes a line easier to believe, and easier to pass on without looking.' }],
    claims: [
      { text: 'Rousseau’s *Confessions* (book 6, written 1765) attributes “Qu’ils mangent de la brioche” to an unnamed great princess; Marie Antoinette was nine; the line was first attributed to her by Alphonse Karr in 1843.', status: 'established', sources: [W('Let_them_eat_cake')] },
      { text: 'Pausanias (10.24.1) records “Know thyself” and “Nothing in excess” at the temple of Apollo at Delphi.', status: 'established', sources: [{ name: 'Pausanias, Description of Greece 10.24 (Theoi)', url: 'https://www.theoi.com/Text/Pausanias10B.html' }] },
      { text: 'In *wēijī*, *jī* means “incipient moment; crucial point”, not opportunity.', status: 'established', sources: [{ name: 'Victor H. Mair: danger + opportunity ≠ crisis', url: 'https://pinyin.info/chinese/crisis.html' }] },
      { text: 'No reliable evidence that Gandhi said “Be the change…”; his 1913 *Indian Opinion* sentence is the closest; the modern wording appears in the 1970s.', status: 'established', sources: [{ name: 'Quote Investigator: Be the change', url: 'https://quoteinvestigator.com/2017/10/23/be-change/' }] },
      { text: 'Marc Winn created the ikigai Venn diagram in May 2014 by adding the word to an existing purpose diagram.', status: 'established', sources: [{ name: 'Marc Winn: What is your ikigai? (2014)', url: 'https://theviewinside.me/what-is-your-ikigai/' }, { name: 'Ikigai Tribe: Ikigai misunderstood', url: 'https://ikigaitribe.com/ikigai/ikigai-misunderstood/' }] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'earth',
    v: 2,
    title: 'One shadow, two worlds',
    topic: 'Science',
    form: 'Puzzle',
    hook: 'How to measure something enormous with a stick.',
    steps: [
      {
        kind: 'choose',
        id: 'shadow',
        setup:
          'Around 240 BCE, Eratosthenes, librarian at Alexandria, knew that at noon on midsummer’s day the Sun stood straight overhead at Syene, far to the south, and an upright stick there cast no shadow. At the same moment in Alexandria, a stick did cast one. He took the Sun to be so far away that its rays arrive side by side.',
        prompt: 'Then what does the shadow show?',
        options: [
          { id: 'near', text: 'Alexandria is nearer to the Sun' },
          { id: 'curve', text: 'The ground curves between the two' },
          { id: 'higher', text: 'Alexandria stands on higher ground' },
        ],
        answer: 'curve',
        reveal: 'And by how much. The shadow’s angle was a fiftieth of a circle, so the distance between the cities was a fiftieth of the way round the world. That made the Earth about 250,000 stadia round. Nobody is sure how long his stadion was, but he was probably within a fifth of the truth.',
      },
      {
        kind: 'choose',
        id: 'flat',
        setup: 'In China, astronomers did a sum with the same kind of stick. The *Zhoubi suanjing*, put together around two thousand years ago, also compares noon shadows in the north and the south. It takes the ground to be flat.',
        prompt: 'Then what do the shadows measure?',
        options: [
          { id: 'height', text: 'How high up the Sun is' },
          { id: 'size', text: 'The size of the Earth, all the same' },
          { id: 'season', text: 'Only the time of year' },
        ],
        answer: 'height',
        reveal: 'On flat ground, a shadow in one place and none in another means that the Sun is close enough to be overhead for some people and not for others. The book puts it 80,000 *li* up. Nothing was wrong with the sum, or with the shadow. With only two sticks, you can’t tell which world you’re in. It takes a third.',
      },
    ],
    meets: [{ idea: 'assume', fares: 'holds', recap: 'Two sticks cast different shadows at noon. One astronomer worked out the size of a round Earth from that. Others worked out how far it was up to the Sun.', adds: 'They had the same kind of shadow. One had taken it for granted that the Sun was far away, the others that the ground was flat.' }],
    claims: [
      { text: 'Eratosthenes found an angle of about 1/50 of a circle between Syene and Alexandria, about 5,000 stadia apart, giving about 250,000 stadia. The length of his stadion is uncertain (common estimates give about 24,000 to 29,000 miles; the true figure is about 25,000).', status: 'established', sources: [{ name: 'APS News: Eratosthenes measures the Earth', url: 'https://www.aps.org/apsnews/2006/06/eratosthenes-measures-earth' }, W('Eratosthenes')] },
      { text: 'The *Zhoubi suanjing* uses the noon shadow of an eight-*chi* gnomon to reckon that the Sun is 80,000 *li* above the ground at the place where there is no shadow.', status: 'established', sources: [{ name: 'Wikisource: Zhoubi suanjing (in Chinese)', url: 'https://zh.wikisource.org/wiki/%E5%91%A8%E9%AB%80%E7%AE%97%E7%B6%93' }, W('Zhoubi_Suanjing')] },
      { text: 'That two noon shadows fit both a round Earth under a distant Sun and a flat Earth under a near one, and that a third place separates them, is geometry.', status: 'established', sources: [W('Eratosthenes')] },
    ],
    checked: '2026-12-17',
  },
  {
    id: 'timeline',
    v: 2,
    title: 'Closer than it looks',
    topic: 'History',
    form: 'Puzzle',
    hook: 'Five moments from the past. Put them in order.',
    steps: [
      {
        kind: 'order',
        id: 'order',
        prompt: 'Put these in order, earliest first.',
        first: 'Earliest',
        last: 'Latest',
        items: [
          { id: 'pyramid', text: 'The Great Pyramid of Giza is built', detail: 'About 2600 BCE' },
          { id: 'mammoth', text: 'The last woolly mammoths die out', detail: 'About 4,000 years ago, on Wrangel Island in the Arctic' },
          { id: 'cleopatra', text: 'Cleopatra dies', detail: '30 BCE' },
          { id: 'oxford', text: 'Teaching is recorded at Oxford', detail: 'By 1096' },
          { id: 'aztec', text: 'The Aztecs found Tenochtitlan', detail: 'Traditionally 1325' },
        ],
        reveal: 'Mammoths were still alive, on an island off Siberia, centuries after the Great Pyramid was finished. And there was teaching at Oxford for more than two hundred years before the Aztecs founded their capital, where Mexico City stands now.',
      },
      {
        kind: 'choose',
        id: 'cleopatra',
        prompt: 'Was Cleopatra closer in time to the building of the Great Pyramid, or to the first Moon landing?',
        options: [
          { id: 'pyramid', text: 'The Great Pyramid' },
          { id: 'moon', text: 'The Moon landing' },
          { id: 'even', text: 'About halfway between' },
        ],
        answer: 'moon',
        reveal: 'The Moon landing, by about five centuries. The Great Pyramid was older to Cleopatra than she is to us.\n\nMammoths come to us in one book, pyramids in another, and Aztecs in a third. No page in any of them says that they overlap.',
      },
    ],
    meets: [{ idea: 'reach', fares: 'holds', recap: 'Mammoths were still alive when the Great Pyramid was built. They seem ages apart because they come in different books.', adds: 'The past arrives already sorted into boxes, and the boxes look like distance.' }],
    claims: [
      { text: 'The Great Pyramid of Giza was built around 2600 BCE.', status: 'established', sources: [W('Great_Pyramid_of_Giza')] },
      { text: 'The last woolly mammoths died on Wrangel Island about 4,000 years ago.', status: 'established', sources: [{ name: 'Science News: The last woolly mammoths', url: 'https://www.sciencenews.org/article/last-woolly-mammoths-species-extinct' }] },
      { text: 'Cleopatra died in August 30 BCE, and Apollo 11 landed on the Moon in July 1969.', status: 'established', sources: [W('Cleopatra'), W('Apollo_11')] },
      { text: 'There is evidence of teaching at Oxford as early as 1096; its foundation date is unknown.', status: 'established', sources: [W('University_of_Oxford')] },
      { text: 'Tenochtitlan’s exact founding date is unclear; 1325 is the traditional date.', status: 'tradition', sources: [W('Tenochtitlan')] },
      { text: 'Why the dates surprise people is Tell’s reading.', status: 'interpretation', sources: [W('Periodization')] },
    ],
    checked: '2026-12-17',
  },
];
