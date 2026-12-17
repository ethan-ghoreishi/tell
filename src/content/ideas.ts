import type { Idea } from '../domain/types';

// The ideas that turn up in more than one round. A line is written to be true
// of every round where the idea holds; what bends or breaks it is said by the
// round that does so (its `adds`). Voices are other people's real words, for
// it or against it.

const W = (page: string) => ({ name: `Wikipedia: ${page.replace(/_/g, ' ').replace(/%27/g, '’')}`, url: `https://en.wikipedia.org/wiki/${page}` });

export const IDEAS: Idea[] = [
  {
    id: 'count',
    line: 'What gets counted gets delivered.',
    voices: [{ text: 'When a measure becomes a target, it ceases to be a good measure.', by: 'Marilyn Strathern, 1997, sharpening a remark by the economist Charles Goodhart', source: W('Goodhart%27s_law') }],
  },
  {
    id: 'nothing',
    line: 'Nothing can be telling you something.',
  },
  {
    id: 'assume',
    line: 'Facts never speak alone. An assumption does some of the talking.',
  },
  {
    id: 'same',
    line: '“The same” always means the same something.',
  },
  {
    id: 'fits',
    line: 'The better a story fits, the less it gets checked.',
  },
  {
    id: 'local',
    line: 'What feels natural may only be local.',
    voices: [{ text: 'Languages differ essentially in what they must convey and not in what they may convey.', by: 'Roman Jakobson, 1959', source: { name: 'Wikiquote: Roman Jakobson', url: 'https://en.wikiquote.org/wiki/Roman_Jakobson' } }],
  },
  {
    id: 'reach',
    line: 'What you’re seeing depends on how it reached you.',
  },
  {
    id: 'fence',
    line: 'An odd rule may be doing a job you can’t see.',
    voices: [{ text: 'If you don’t see the use of it, I certainly won’t let you clear it away.', by: 'G. K. Chesterton, about a fence across a road, in *The Thing* (1929)', source: { name: 'Wikipedia: G. K. Chesterton', url: 'https://en.wikipedia.org/wiki/G._K._Chesterton#Chesterton%27s_fence' } }],
  },
  {
    id: 'ending',
    line: 'How it turned out depends on when you stop looking.',
  },
  {
    id: 'useless',
    line: '“Useless” may only mean that nobody has seen the use yet.',
  },
];
