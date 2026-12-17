import { useEffect, useRef } from 'react';
import { CONTENT } from '../content';
import { advance, begin, clear, lastPlay, nextUp, onTable, played, returning, skip } from '../domain/engine';
import type { TellState } from '../domain/types';
import { Returning } from '../returning';
import { RoundPlay } from '../round';
import { store } from '../store/store';
import { Screen, toTop } from '../ui';

// Play opens straight into the round on the table: the one left part-way, or
// the next. When it ends, either an idea from an earlier round returns, or the
// next round begins. Nothing announces which.

export function PlayPage({ state, notices }: { state: TellState; notices: React.ReactNode }) {
  const table = onTable(state, CONTENT);
  const over = table && table.open.at === table.round.steps.length;
  const back = over ? returning(state, CONTENT, table.round) : null;

  // A new round, or a returning idea, in place of the last screen starts at the top.
  const on = `${table?.round.id}${over ? '/back' : ''}`;
  const was = useRef(on);
  useEffect(() => {
    if (was.current === on) return;
    was.current = on;
    toTop();
  }, [on]);

  const bar = (
    <>
      <span className="wordmark">Tell</span>
      <a className="bar-link" href="#/book">
        My Book
      </a>
    </>
  );
  if (!table)
    return (
      <Screen bar={bar}>
        {notices}
        <AllPlayed state={state} />
      </Screen>
    );
  const { round, open } = table;
  const done = () => store.update((s) => clear(s, round.id));
  if (back)
    return (
      <Screen bar={bar} tone="idea">
        <Returning key={round.id} state={state} open={open} back={back} onNext={done} />
      </Screen>
    );
  // Something else to play, if this one is passed over.
  const others = nextUp(skip(state, round.id), CONTENT)?.id !== round.id;
  return (
    <Screen bar={bar}>
      {notices}
      <RoundPlay
        key={round.id}
        round={round}
        open={open}
        onSkip={others ? () => store.update((s) => skip(s, round.id)) : undefined}
        onEnd={() => (returning(state, CONTENT, round) ? store.update((s) => advance(s, open)) : done())}
      />
    </Screen>
  );
}

/** Every round played: said plainly, with the one played longest ago to play again, now that others have joined it. */
function AllPlayed({ state }: { state: TellState }) {
  const longest = played(state, CONTENT).at(-1)!;
  const ago = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(lastPlay(state, longest.id)!.at));
  return (
    <section className="stack" aria-labelledby="all-played">
      <h1 className="title" id="all-played" tabIndex={-1}>
        You’ve played every round
      </h1>
      <p className="prose">New rounds come with updates to Tell. Until then, an early round can play differently now: ideas it shares with later ones will turn up at its end.</p>
      <button className="option" onClick={() => store.update((s) => begin(s, longest))}>
        <span className="option-text">
          Play “{longest.title}” again
          <span className="dim small block">Last played {ago}</span>
        </span>
      </button>
      <p>
        <a className="link" href="#/rounds">
          Or pick any round
        </a>
      </p>
    </section>
  );
}
