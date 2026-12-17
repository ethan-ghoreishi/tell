import { CONTENT, roundById } from '../content';
import { begin, entry, hasPlayed, lastPlay } from '../domain/engine';
import type { Round, TellState } from '../domain/types';
import { RoundHead, Sources, StepBlock } from '../round';
import { store } from '../store/store';
import { Dock, Screen } from '../ui';

// Every round, to pick from; and a finished round to read again, as it was
// answered, with the ideas it carries.

/** A round goes onto the table, and the table is Play. */
export const playRound = (round: Round) => {
  store.update((s) => begin(s, round));
  location.hash = '#/';
};

export function RoundList({ rounds, state }: { rounds: Round[]; state: TellState }) {
  return (
    <ul className="rounds">
      {rounds.map((r) => {
        const text = (
          <>
            <span className="row-title">{r.title}</span>
            <span className="dim small">{r.hook}</span>
          </>
        );
        return (
          <li key={r.id}>
            {hasPlayed(state, r.id) ? (
              <a className="round-row" href={`#/round/${r.id}`}>
                {text}
              </a>
            ) : (
              <button className="round-row" onClick={() => playRound(r)}>
                {text}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function RoundsPage({ state, back }: { state: TellState; back: React.ReactNode }) {
  const groups = [
    { title: 'Not played yet', rounds: CONTENT.rounds.filter((r) => !hasPlayed(state, r.id)) },
    { title: 'Played', rounds: CONTENT.rounds.filter((r) => hasPlayed(state, r.id)) },
  ].filter((g) => g.rounds.length);
  return (
    <Screen bar={back}>
      <div className="stack">
        <h1 className="title" tabIndex={-1}>
          All rounds
        </h1>
        <p className="prose">In any order, as often as you like.</p>
        {groups.map((g) => (
          <section key={g.title} className="stack" aria-label={g.title}>
            {groups.length > 1 && <h2 className="section-title">{g.title}</h2>}
            <RoundList rounds={g.rounds} state={state} />
          </section>
        ))}
      </div>
    </Screen>
  );
}

export function RoundPage({ state, id, back }: { state: TellState; id: string; back: React.ReactNode }) {
  const round = roundById(id);
  if (!round || !hasPlayed(state, id))
    return (
      <Screen bar={back}>
        <div className="stack">
          <h1 className="title" tabIndex={-1}>
            {round ? round.title : 'This round isn’t in Tell any more'}
          </h1>
          {round ? (
            <>
              <p className="prose">{round.hook}</p>
              <Dock>
                <button className="btn btn-primary" onClick={() => playRound(round)}>
                  Play it
                </button>
              </Dock>
            </>
          ) : (
            <p>
              <a className="link" href="#/rounds">
                See all rounds
              </a>
            </p>
          )}
        </div>
      </Screen>
    );
  // Answers are shown only beside the wording they were given to.
  const play = lastPlay(state, id)!;
  const answers = play.v === round.v ? play.answers : {};
  const ideas = round.meets.map((m) => entry(state, CONTENT, m.idea)).filter((e) => e !== null);
  return (
    <Screen bar={back}>
      <article className="round" aria-labelledby="round-title">
        <RoundHead round={round} />
        {play.v !== round.v && <p className="dim small">This round has been revised since it was played, so the answers given then aren’t shown.</p>}
        {round.steps.map((s) => (
          <div key={s.id} className="step">
            <StepBlock step={s} answer={answers[s.id]} />
          </div>
        ))}
        {ideas.length > 0 && (
          <section className="stack" aria-labelledby="round-ideas">
            <h2 className="section-title" id="round-ideas">
              In my Book
            </h2>
            {ideas.map((e) => (
              <a key={e.id} className="idea-link" href={`#/idea/${e.id}`}>
                {e.kept?.words ?? e.line}
              </a>
            ))}
          </section>
        )}
        <Sources round={round} />
        <Dock>
          <button className="btn" onClick={() => playRound(round)}>
            Play it again
          </button>
        </Dock>
      </article>
    </Screen>
  );
}
