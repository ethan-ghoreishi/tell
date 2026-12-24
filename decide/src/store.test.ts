import { describe, expect, it } from 'vitest';
import { EMPTY, hold, leave, parts, put, rename, said, see, settle, wait, write, type Doc, type Go, type Matter } from './model';
import { createStore, KEY, type StorageLike } from './store';
import { read } from './validate';

const AT = '2026-10-12T22:40:00.000Z';
const matter = (id: string, ...goes: Go[]): Matter => ({ id, name: id, goes: goes.length ? goes : [{ is: 'open', at: AT }] });
const doc = (...matters: Matter[]): Doc => ({ app: 'tell-decide', version: 1, matters });
const add = (m: Matter) => (d: Doc) => ({ ...d, matters: [m, ...d.matters] });

/** One device's storage, shared by every tab that opens it. `full` makes it refuse to save. */
function device(initial?: string) {
  const items = new Map(initial === undefined ? [] : [[KEY, initial]]);
  const storage: StorageLike & { full: boolean } = {
    full: false,
    getItem: (key) => items.get(key) ?? null,
    setItem(key, value) {
      if (this.full) throw new Error('quota exceeded');
      items.set(key, value);
    },
  };
  return { storage, saved: () => items.get(KEY) };
}
const ids = (s: ReturnType<typeof createStore>) => {
  const now = s.get();
  return 'doc' in now ? now.doc.matters.map((m) => m.id) : now.refused;
};

describe('the store', () => {
  it('starts empty, saves every change, and reads it back', () => {
    const { storage, saved } = device();
    const tell = createStore(storage);
    expect(ids(tell)).toEqual([]);
    expect(saved()).toBeUndefined();
    tell.update(add(matter('a')));
    tell.update((d) => d);
    expect(JSON.parse(saved()!)).toEqual(doc(matter('a')));
    expect(ids(createStore(storage))).toEqual(['a']);
  });

  it('never undoes what another tab saved', () => {
    const { storage } = device();
    const [one, two] = [createStore(storage), createStore(storage)];
    one.update(add(matter('a')));
    two.update(add(matter('b')));
    expect(ids(two)).toEqual(['b', 'a']);
    one.sync();
    expect(ids(one)).toEqual(['b', 'a']);
  });

  it('keeps what it couldn’t save, says so, and saves it later on top of what another tab did', () => {
    const { storage, saved } = device();
    const [one, two] = [createStore(storage), createStore(storage)];
    storage.full = true;
    one.update(add(matter('a')));
    expect(one.get()).toMatchObject({ unsaved: 'quota exceeded' });
    expect(ids(one)).toEqual(['a']);
    storage.full = false;
    two.update(add(matter('b')));
    one.sync();
    expect(one.get()).not.toHaveProperty('unsaved');
    expect(ids(one)).toEqual(['a', 'b']);
    expect(read(saved()!)).toEqual({ doc: doc(matter('a'), matter('b')) });
  });

  it('knows when another tab has changed the record, and never takes its own changes for that', () => {
    const { storage } = device();
    const [one, two] = [createStore(storage), createStore(storage)];
    one.update(add(matter('a')));
    storage.full = true;
    one.update(add(matter('b')));
    storage.full = false;
    one.sync();
    expect(one.elsewhere()).toBe(0);
    two.update(add(matter('c')));
    one.sync();
    one.sync();
    expect(one.elsewhere()).toBe(1);
  });

  it('leaves data it can’t read exactly as it is until it is replaced on purpose', () => {
    for (const [text, newer] of [['{"app":', false], ['{"app":"tell-decide","version":2,"matters":[]}', true]] as const) {
      const { storage, saved } = device(text);
      const tell = createStore(storage);
      expect(tell.get()).toMatchObject({ raw: text, newer });
      tell.update(add(matter('a')));
      expect(saved()).toBe(text);
      storage.full = true;
      expect(tell.replace(doc(matter('b')))).toBe('quota exceeded');
      expect(tell.get()).toMatchObject({ raw: text });
      storage.full = false;
      expect(tell.replace(doc(matter('b')))).toBeNull();
      expect(ids(tell)).toEqual(['b']);
    }
  });

  it('never replaces a record it can read with one it couldn’t', () => {
    const { storage, saved } = device(JSON.stringify(doc(matter('a'))));
    const tell = createStore(storage);
    tell.update(add({ ...matter('b'), goes: [] }));
    expect(tell.get()).toMatchObject({ unsaved: 'matter 1 has no history' });
    expect(read(saved()!)).toEqual({ doc: doc(matter('a')) });
  });

  it('says so when the browser won’t let it read at all', () => {
    const denied = () => {
      throw new Error('denied');
    };
    const blocked = { getItem: denied, setItem: denied };
    expect(createStore(blocked).get()).toMatchObject({ refused: 'this browser wouldn’t let Tell read its storage (denied)', raw: '' });
  });
});

describe('reading a record', () => {
  const full = doc(
    matter('a', { is: 'stands', at: AT, call: 'keep them', unless: 'the pads stop being made', held: AT }, { is: 'waiting', at: AT, call: 'buy the XM6', unless: 'they cost over £250' }, { is: 'open', at: AT, call: 'b' }),
    matter('b', { is: 'waiting', at: AT, need: 'whether the agent does repairs', until: '2027-01-24' }),
    matter('c', { is: 'left', at: AT, call: 'go', until: '2028-02-29' }),
  );
  const error = (value: unknown) => read(typeof value === 'string' ? value : JSON.stringify(value));

  it('accepts everything the app can write, unchanged', () => {
    expect(read(JSON.stringify(full))).toEqual({ doc: full });
  });

  it('can always read back what the app writes, whatever was typed and in whatever order', () => {
    let seed = 8;
    const upTo = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const text = () => ['', ' ', '  \n', '.', '…', 'keep them', 'keep them ', 'the pads, or “anything”', 'go, unless it rains', '🎧', '\u0000', '\ud83c'][upTo(12)];
    const when = () => new Date(Date.parse(AT) + upTo(1e9) * 1000).toISOString();
    let written = EMPTY;
    const reached = new Set<string>();
    for (let i = 0; i < 4000; i++) {
      const id = 'abc'[upTo(3)];
      const afresh = !upTo(3);
      // As the screens do: what can be agreed to is what was read, and there has to be some.
      const { call, unless } = parts({ call: text(), unless: text() });
      const need = said(text());
      const change = [
        () => put(id, { id, name: `matter ${id}`, goes: [{ is: upTo(2) ? 'open' : 'left', at: when() }] }),
        () => upTo(9) ? hold(id, when()) : put(id, undefined),
        () => write(id, { call: text(), unless: text(), need: text() }, when(), afresh),
        () => call ? settle(id, { call, unless }, when(), afresh) : hold(id, when()),
        () => call && unless ? wait(id, { call, unless }, when()) : need ? wait(id, { need }, when()) : hold(id, when()),
        () => leave(id, when(), afresh),
        () => see(id, ['', '2027-02-28', '2020-01-01'][upTo(3)], when()),
        () => rename(id, text()),
      ][upTo(8)]();
      written = change(written);
      expect(read(JSON.stringify(written))).toEqual({ doc: written });
      written.matters.forEach((m) => reached.add(`${m.goes.at(-1)!.is} after ${m.goes.at(-2)?.is}`));
    }
    expect(reached).toContain('stands after waiting');
    expect(reached).toContain('left after stands');
    expect(reached.size).toBeGreaterThanOrEqual(10);
  });

  it('refuses the other Tell’s record, another app’s, a newer one and a broken one, and says which', () => {
    expect(error({ schema: 8, plays: [] })).toEqual({ error: 'it belongs to the other Tell, the game', newer: false });
    expect(error({ app: 'strata' })).toEqual({ error: 'it isn’t from Tell Decide', newer: false });
    expect(error({ ...full, version: 9 })).toEqual({ error: 'it was saved by a newer version of this app', newer: true });
    expect(error('{')).toEqual({ error: 'it isn’t readable as JSON', newer: false });
    expect(error('null')).toEqual({ error: 'it isn’t a record', newer: false });
    expect(error({ ...full, version: undefined })).toMatchObject({ error: 'it has no version' });
  });

  it.each<[string, (d: Doc) => unknown]>([
    ['matter 1 has an id that can’t be opened', (d) => (d.matters[0].id = 'a/b')],
    ['matter 1 has an id that can’t be opened', (d) => (d.matters[0].id = 'x y?z#1')],
    ['the name of matter 1 has no words', (d) => (d.matters[0].name = ' … ')],
    ['matter 2 has no history', (d) => (d.matters[1].goes = [])],
    ['matter 1 has a history of something other than answers', (d) => d.matters[0].goes.splice(1, 1, { is: 'left', at: AT, call: 'go' })],
    ['matter 1 has a history of something other than answers', (d) => d.matters[0].goes.splice(1, 1, { is: 'open', at: AT, call: 'go' })],
    ['matter 1 has a history of something other than answers', (d) => d.matters[0].goes.splice(1, 1, { is: 'waiting', at: AT, need: 'the price' })],
    ['matter 2, answer 1, doesn’t say where it stands', (d) => Object.assign(d.matters[1].goes[0], { is: 'toString' })],
    ['matter 2, answer 1, has no words', (d) => (d.matters[1].goes[0].need = ' ')],
    ['matter 1, answer 1, has no date', (d) => (d.matters[0].goes[0].at = '2026-02-31T10:00:00.000Z')],
    ['matter 2, answer 1, has a day that isn’t one', (d) => (d.matters[1].goes[0].until = '2027-02-31')],
    ['matter 1, answer 1, stands without an answer', (d) => (d.matters[0].goes[0].call = '...')],
    ['matter 1, answer 1, holds “until”, which doesn’t belong there', (d) => (d.matters[0].goes[0].until = '2099-01-01')],
    ['matter 1, answer 2, has nothing to find out first', (d) => delete d.matters[0].goes[1].unless],
    ['matter 2, answer 1, has nothing to find out first', (d) => delete d.matters[1].goes[0].need],
    ['matter 2 holds “aim”, which doesn’t belong there', (d) => Object.assign(d.matters[1], { aim: 'peace' })],
    ['matter 2, answer 1, has a day that isn’t one', (d) => (d.matters[1].goes[0].until = 'NaN-NaN-NaN')],
    ['matter 2, answer 1, has nothing to find out first', (d) => (d.matters[1].goes[0].need = '…')],
    ['matter 2, answer 1, has nothing to find out first', (d) => (d.matters[1].goes[0].call = 'go')],
    ['it holds “extra”, which doesn’t belong there', (d) => Object.assign(d, { extra: 1 })],
    ['two of its matters have the same id', (d) => (d.matters[1].id = 'a')],
  ])('refuses a record where %s', (problem, breakIt) => {
    const broken = structuredClone(full);
    breakIt(broken);
    expect(error(broken)).toEqual({ error: problem, newer: false });
  });
});
