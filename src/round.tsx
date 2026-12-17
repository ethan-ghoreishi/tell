import { useEffect, useRef } from 'react';
import { advance, answer } from './domain/engine';
import { STATUSES, type Answer, type Open, type Round, type Step } from './domain/types';
import { StepControl } from './steps';
import { store } from './store/store';
import { Dock, Inline, Rich } from './ui';

// A round in play: its steps one under another, each answered before it is
// explained. Every answer is saved as it's given, and the last one records the
// round, so closing Tell at any point loses nothing.

/** Respect reduced motion when bringing new content into view. */
const smooth = () => (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

/** Keep what was just answered, and as much as fits of what follows it, on screen. */
const showFrom = (el: Element | null | undefined) => el?.scrollIntoView({ behavior: smooth(), block: 'start' });

export function RoundPlay({ round, open, onSkip, onEnd }: { round: Round; open: Open; onSkip?: () => void; onEnd: () => void }) {
  const latest = useRef<HTMLDivElement>(null);
  const lastAt = useRef(open.at);
  useEffect(() => {
    if (open.at === lastAt.current) return;
    lastAt.current = open.at;
    showFrom(latest.current);
    latest.current?.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
  }, [open.at]);

  const step = round.steps[open.at];
  const answered = open.answers[step.id] !== undefined;
  const last = open.at === round.steps.length - 1;
  return (
    <article className="round" aria-labelledby="round-title">
      <RoundHead round={round} onSkip={onSkip && !Object.keys(open.answers).length ? onSkip : undefined} />
      {round.steps.slice(0, open.at + 1).map((s, i) => (
        <div key={s.id} className="step" ref={i === open.at ? latest : undefined}>
          <StepBlock step={s} answer={open.answers[s.id]} current={i === open.at} onAnswer={(a) => store.update((st) => answer(st, round, open, a, new Date()))} />
        </div>
      ))}
      {last && answered && <Sources round={round} />}
      {answered && (
        <Dock>
          <button className="btn btn-primary" onClick={last ? onEnd : () => store.update((s) => advance(s, open))}>
            {last ? 'Next' : 'Continue'}
          </button>
        </Dock>
      )}
    </article>
  );
}

export function RoundHead({ round, onSkip }: { round: Round; onSkip?: () => void }) {
  return (
    <header className="round-head">
      <h1 className="title" id="round-title" tabIndex={-1}>
        {round.title}
      </h1>
      <div className="round-form">
        <p>{round.form}</p>
        {onSkip && (
          <button className="link" onClick={onSkip}>
            Skip
          </button>
        )}
      </div>
    </header>
  );
}

/** One step. Without `onAnswer` it is only read: a finished round, in the Book. */
export function StepBlock({ step, answer, current = false, onAnswer }: { step: Step; answer?: Answer; current?: boolean; onAnswer?: (a: Answer) => void }) {
  const asked = useRef<HTMLHeadingElement>(null);
  const reveal = useRef<HTMLDivElement>(null);
  const answered = answer !== undefined;
  // The reveal takes focus from the option just tapped, which is now disabled.
  const was = useRef(answered);
  useEffect(() => {
    if (!answered || was.current || !current) return;
    was.current = true;
    const main = reveal.current?.closest('main');
    if (reveal.current && main && reveal.current.getBoundingClientRect().bottom > main.getBoundingClientRect().bottom) showFrom(asked.current);
    reveal.current?.focus({ preventScroll: true });
  }, [answered, current]);
  const reply = step.kind === 'choose' && answered ? step.options.find((o) => o.id === answer)?.reply : undefined;
  return (
    <section aria-label={step.prompt.replace(/\*/g, '')}>
      {step.setup && (
        <div className="prose">
          <Rich text={step.setup} />
        </div>
      )}
      <h2 className="prompt" tabIndex={-1} ref={asked}>
        <Inline text={step.prompt} />
      </h2>
      {(onAnswer || answered) && <StepControl step={step} answer={answer} onAnswer={onAnswer ?? (() => {})} />}
      {(answered || !onAnswer) && (
        <div className={`reveal prose${current ? ' rise' : ''}`} ref={reveal} tabIndex={-1}>
          {reply && (
            <p className="reply">
              <Inline text={reply} />
            </p>
          )}
          <Rich text={step.reveal} />
          {step.views && (
            <dl className="views">
              {step.views.map((v) => (
                <div key={v.who}>
                  <dt>{v.who}</dt>
                  <dd>
                    <Inline text={v.view} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </section>
  );
}

export function Sources({ round }: { round: Round }) {
  return (
    <details className="sources">
      <summary>Sources</summary>
      <ul className="claims">
        {round.claims.map((c, i) => (
          <li key={i}>
            <p>
              <strong className="status">{STATUSES[c.status]}.</strong> <Inline text={c.text} />
            </p>
            <ul className="source-links">
              {c.sources.map((s) => (
                <li key={s.url}>
                  <a className="link" href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {round.note && (
        <p>
          <Inline text={round.note} />
        </p>
      )}
      <p className="dim">Checked against these sources on {round.checked}.</p>
    </details>
  );
}
