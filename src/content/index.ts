import type { Collection } from '../domain/engine';
import { IDEAS } from './ideas';
import { PACK_1 } from './pack-1';
import { PACK_2 } from './pack-2';

// Every round, in the order a first run meets them. The order matters early
// on: an idea should first return by the third round, and first break a few
// rounds later. A new round goes wherever it makes the better neighbour.

const ORDER =
  'rats night-sky windows ship reward north earth silence cassava vermeer fair opera fortress coelacanth doors quotes ants quixote horses planet frontier pasture lines timeline goose shrine chickens behind numbers cats'.split(' ');

const ALL = [...PACK_1, ...PACK_2];

/** A round missing from the order still appears, at the end; content.test.ts says so. */
const place = (id: string) => (ORDER.indexOf(id) + 1 || ORDER.length + 1);

export const CONTENT: Collection = { rounds: ALL.sort((a, b) => place(a.id) - place(b.id)), ideas: IDEAS };

export const roundById = (id: string) => CONTENT.rounds.find((r) => r.id === id);
