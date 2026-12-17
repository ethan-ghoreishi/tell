import { useState } from 'react';
import { CONTENT } from '../content';
import { bookIdeas, bookText, entry, matches, played, type Entry } from '../domain/engine';
import type { TellState } from '../domain/types';
import { Discs } from '../discs';
import { KeepRow, PlaceText } from '../returning';
import { Back, Inline, Screen, download, localDay } from '../ui';
import { RoundList } from './Rounds';

// My Book keeps itself. An idea enters it once two rounds have met it, and
// gains from every round that meets it after that; the rounds played are below.

const SEARCH_FROM = 8;

export function BookPage({ state, notices }: { state: TellState; notices?: React.ReactNode }) {
  const [query, setQuery] = useState('');
  const ideas = bookIdeas(state, CONTENT);
  const rounds = played(state, CONTENT);
  const found = {
    ideas: ideas.filter((e) => matches(query, e.line, e.kept?.words, ...e.places.flatMap((p) => [p.round.title, p.meeting.recap, p.meeting.adds]), ...(e.idea?.voices ?? []).flatMap((v) => [v.text, v.by]))),
    rounds: rounds.filter((r) => matches(query, r.title, r.topic, r.form, r.hook, ...r.meets.map((m) => m.recap))),
  };
  return (
    <Screen bar={<Back to="">Play</Back>}>
      <div className="stack">
        {notices}
        <h1 className="title" tabIndex={-1}>
          My Book
        </h1>
        {ideas.length + rounds.length >= SEARCH_FROM && (
          <>
            <label className="sr-only" htmlFor="book-search">
              Search my Book
            </label>
            <input id="book-search" className="field" type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </>
        )}
        {!ideas.length && <p className="prose">Nothing to save here: the Book fills itself. When an idea turns up in a second round, it gets a page, and every round that meets it afterwards adds to it.</p>}
        {found.ideas.length > 0 && (
          <ul className="ideas" aria-label="Ideas">
            {found.ideas.map((e) => (
              <li key={e.id}>
                <IdeaRow entry={e} />
              </li>
            ))}
          </ul>
        )}
        {query.trim() && !found.ideas.length && !found.rounds.length && (
          <p className="dim" role="status">
            Nothing in the Book matches “{query.trim()}”.
          </p>
        )}
        {found.rounds.length > 0 && (
          <section className="stack" aria-labelledby="book-rounds">
            <h2 className="section-title" id="book-rounds">
              Rounds played
            </h2>
            <RoundList rounds={found.rounds} state={state} />
          </section>
        )}
        <nav className="more" aria-label="More">
          <a className="link" href="#/rounds">
            All rounds
          </a>
          {(ideas.length > 0 || rounds.length > 0) && (
            <button className="link" onClick={() => download(`tell-book-${localDay(new Date())}.txt`, bookText(state, CONTENT), 'text/plain')}>
              Download my Book as text
            </button>
          )}
          <a className="link" href="#/about">
            About Tell and your data
          </a>
        </nav>
      </div>
    </Screen>
  );
}

const IdeaRow = ({ entry: e }: { entry: Entry }) => (
  <a className="idea-row" href={`#/idea/${e.id}`}>
    <Discs fares={e.places.map((p) => p.meeting.fares)} />
    <span>
      <span className="idea-row-line">{e.kept?.words ?? e.line}</span>
      {e.kept && <span className="dim small block">{e.kept.words ? 'Kept, in my words' : 'Kept'}</span>}
    </span>
  </a>
);

export function IdeaPage({ state, id, back }: { state: TellState; id: string; back: React.ReactNode }) {
  const e = entry(state, CONTENT, id);
  if (!e)
    return (
      <Screen bar={back}>
        <div className="stack">
          <h1 className="title" tabIndex={-1}>
            Not in your Book yet
          </h1>
          <p className="prose">An idea gets its page once two rounds have met it.</p>
        </div>
      </Screen>
    );
  const words = e.kept?.words;
  return (
    <Screen bar={back}>
      <article className="stack">
        {e.places.length > 0 && <Discs className="discs-page" fares={e.places.map((p) => p.meeting.fares)} />}
        <h1 className="idea-line" tabIndex={-1}>
          {words ?? e.line}
        </h1>
        {words && <p className="prose dim">Tell’s words: {e.line}</p>}
        <KeepRow idea={e} kept={e.kept} />
        <ol className="places" aria-label="Where you met it">
          {e.places.map((p) => (
            <li key={p.round.id}>
              <a href={`#/round/${p.round.id}`}>
                <PlaceText state={state} place={p} adds />
              </a>
            </li>
          ))}
        </ol>
        {!!e.idea?.voices?.length && (
          <section className="stack" aria-labelledby="voices">
            <h2 className="section-title" id="voices">
              Others on it
            </h2>
            {e.idea.voices.map((v) => (
              <figure key={v.by} className="voice">
                <blockquote>
                  <Inline text={`“${v.text}”`} />
                </blockquote>
                <figcaption>
                  <Inline text={v.by} />{' '}
                  <a className="link" href={v.source.url} target="_blank" rel="noopener noreferrer">
                    {v.source.name}
                  </a>
                </figcaption>
              </figure>
            ))}
          </section>
        )}
      </article>
    </Screen>
  );
}
