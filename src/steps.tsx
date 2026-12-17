import { useEffect, useState } from 'react';
import { amount, scrambled } from './domain/engine';
import type { Answer, Step } from './domain/types';
import { CheckIcon, Dock, Inline, plain } from './ui';

// The ways a step is played: pick one, set a slider, put things in order,
// make a quick series of calls, or listen. Each shows its control until it's
// answered, then the answer given beside the right one, where there is one:
// blue for the player's, yellow for the answer, green where they meet.
// A step that needs confirming puts its button in the dock.

type Props<K extends Step['kind']> = { step: Extract<Step, { kind: K }>; answer?: Answer; onAnswer: (a: Answer) => void };

export function StepControl(p: { step: Step; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const { step } = p;
  if (step.kind === 'choose') return <Choose {...p} step={step} />;
  if (step.kind === 'estimate') return <Estimate {...p} step={step} />;
  if (step.kind === 'order') return <Order {...p} step={step} />;
  if (step.kind === 'quickfire') return <Quickfire {...p} step={step} />;
  return <Listen {...p} step={step} />;
}

/** Options to pick from; once picked, only the pick and the right answer stay. */
export function Options({ label, options, right, picked, onPick }: { label: string; options: { id: string; text: string }[]; right?: string; picked?: string; onPick: (id: string) => void }) {
  const done = picked !== undefined;
  return (
    <div className="options" role="group" aria-label={plain(label)}>
      {options
        .filter((o) => !done || o.id === picked || o.id === right)
        .map((o) => {
          const mine = done && o.id === picked;
          const yes = done && o.id === right;
          return (
            <button key={o.id} className={`option${mine ? ' mine' : ''}${yes ? ' yes' : ''}`} disabled={done} onClick={() => onPick(o.id)}>
              <span className="option-text">
                <Inline text={o.text} />
              </span>
              {(mine || yes) && <span className="option-tag">{mine && yes ? <CheckIcon role="img" aria-hidden={false} aria-label="Your answer, and right" /> : mine ? 'Your answer' : 'The answer'}</span>}
            </button>
          );
        })}
    </div>
  );
}

const Choose = ({ step, answer, onAnswer }: Props<'choose'>) => <Options label={step.prompt} options={step.options} right={step.answer} picked={answer as string | undefined} onPick={onAnswer} />;

function Estimate({ step, answer, onAnswer }: Props<'estimate'>) {
  // No value until the player moves the slider: a starting value would be a hint.
  const [value, setValue] = useState<number | null>(null);
  const fmt = (n: number) => amount(n, step.unit);
  if (typeof answer === 'number') {
    const at = (n: number) => `${((n - step.min) / (step.max - step.min)) * 100}%`;
    return (
      <div className="estimate">
        {step.figure && <Lines percent={answer} />}
        <div className={`scale${answer === step.answer ? ' met' : ''}`} aria-hidden="true">
          <span className="scale-mark yes" style={{ left: at(step.answer) }} />
          <span className="scale-mark mine" style={{ left: at(answer) }} />
        </div>
        <dl className="estimate-result">
          <div className="mine">
            <dt>{step.figure ? 'You set it at' : 'Your guess'}</dt>
            <dd>{fmt(answer)}</dd>
          </div>
          <div className="yes">
            <dt>{step.figure ? 'Equal is' : 'The answer'}</dt>
            <dd>{fmt(step.answer)}</dd>
          </div>
        </dl>
      </div>
    );
  }
  const v = value ?? step.min;
  const nudge = (d: number) => setValue(Math.min(step.max, Math.max(step.min, v + d)));
  const shown = value === null ? (step.figure ? 'Move the slider' : 'Slide to guess') : step.figure ? '' : fmt(value);
  return (
    <div className="estimate">
      {step.figure && <Lines percent={v} />}
      {(!step.figure || value === null) && (
        <output className={`readout${value === null ? ' unset' : ''}`} htmlFor={`${step.id}-range`} aria-live="polite">
          {shown}
        </output>
      )}
      <div className="estimate-row">
        <button className="btn btn-icon" aria-label="Less" onClick={() => nudge(-step.step)} disabled={value === null || v <= step.min}>
          −
        </button>
        <input
          id={`${step.id}-range`}
          className="range"
          type="range"
          min={step.min}
          max={step.max}
          step={step.step}
          value={v}
          aria-label={plain(step.prompt)}
          aria-valuetext={value === null ? 'Not set yet' : fmt(v)}
          onChange={(e) => setValue(Number(e.target.value))}
        />
        <button className="btn btn-icon" aria-label="More" onClick={() => nudge(step.step)} disabled={v >= step.max}>
          +
        </button>
      </div>
      <Dock>
        <button className="btn btn-primary" disabled={value === null} onClick={() => value !== null && onAnswer(value)}>
          {step.figure ? 'They look the same' : value === null ? 'Lock in' : `Lock in ${fmt(value)}`}
        </button>
      </Dock>
    </div>
  );
}

/** Two lines, one with fins pointing out and one with fins pointing in; the second's length is a percentage of the first's. */
function Lines({ percent }: { percent: number }) {
  const half = 80;
  const own = (half * percent) / 100;
  const fin = 18;
  const line = (y: number, h: number, out: 1 | -1) => `M${170 - h} ${y}H${170 + h}M${170 - h - out * fin} ${y - fin}L${170 - h} ${y}L${170 - h - out * fin} ${y + fin}M${170 + h + out * fin} ${y - fin}L${170 + h} ${y}L${170 + h + out * fin} ${y + fin}`;
  return (
    <svg className="lines" viewBox="0 0 340 150" role="img" aria-label={`Two lines. The lower one is ${percent}% as long as the upper one.`}>
      <path d={line(36, half, 1)} />
      <path d={line(114, own, -1)} />
    </svg>
  );
}

const ordinal = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][n - 1];

function Order({ step, answer, onAnswer }: Props<'order'>) {
  const [placed, setPlaced] = useState<string[]>([]);
  const byId = (id: string) => step.items.find((i) => i.id === id)!;
  if (Array.isArray(answer)) {
    const mine = answer as string[];
    return (
      <ol className="order-result">
        {step.items.map((item, i) => {
          const right = mine[i] === item.id;
          return (
            <li key={item.id} className={right ? 'met' : undefined}>
              <span className="order-n">{i + 1}</span>
              <span className="order-body">
                <span>
                  <Inline text={item.text} />
                </span>
                <span className="dim small">
                  <Inline text={item.detail} />
                </span>
                {!right && <span className="order-mine small">You put it {ordinal(mine.indexOf(item.id) + 1)}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }
  const pool = scrambled(step.items).filter((i) => !placed.includes(i.id));
  return (
    <div className="order">
      <ol className="slots" aria-label={`Your order, ${step.first.toLowerCase()} first`}>
        {step.items.map((_, i) => {
          const id = placed[i];
          return (
            <li key={i} className={id ? 'slot filled' : 'slot'}>
              <span className="order-n">{i + 1}</span>
              {id ? (
                <button className="slot-item" aria-label={`${plain(byId(id).text)}, placed ${i + 1}. Tap to take it out.`} onClick={() => setPlaced((p) => p.filter((x) => x !== id))}>
                  <Inline text={byId(id).text} />
                </button>
              ) : (
                <span className="slot-end">{i === 0 ? step.first : i === step.items.length - 1 ? step.last : ''}</span>
              )}
            </li>
          );
        })}
      </ol>
      {pool.length > 0 && (
        <div className="options" role="group" aria-label="Items to place">
          {pool.map((i) => (
            <button key={i.id} className="option" onClick={() => setPlaced((p) => [...p, i.id])}>
              <span className="option-text">
                <Inline text={i.text} />
              </span>
            </button>
          ))}
        </div>
      )}
      <Dock>
        <button className="btn btn-primary" disabled={pool.length > 0} onClick={() => onAnswer(placed)}>
          That’s my order
        </button>
      </Dock>
    </div>
  );
}

function Quickfire({ step, answer, onAnswer }: Props<'quickfire'>) {
  const [calls, setCalls] = useState<number[]>([]);
  const given = Array.isArray(answer) ? (answer as number[]) : calls;
  const call = (n: number) => {
    const next = [...calls, n];
    setCalls(next);
    if (next.length === step.items.length) onAnswer(next);
  };
  return (
    <ol className="calls">
      {step.items.slice(0, given.length + 1).map((item, i) => {
        const mine = given[i];
        return (
          <li key={item.id} className="call">
            <p className="call-text">
              <Inline text={item.text} />
            </p>
            {mine === undefined ? (
              <div className="call-buttons" role="group" aria-label={plain(item.text)}>
                {step.labels.map((label, n) => (
                  <button key={label} className="btn" onClick={() => call(n)}>
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p className={`verdict${item.answer === undefined ? ' mine' : mine === item.answer ? ' met' : ' yes'}`}>
                  <strong>{step.labels[item.answer ?? mine]}</strong>
                  <span>{item.answer === undefined || mine === item.answer ? 'as you said' : `you said: ${step.labels[mine].toLowerCase()}`}</span>
                </p>
                <p className="dim small">
                  <Inline text={item.note} />
                </p>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The length of the piece this step was made for: John Cage's 4′33″. */
const FULL = 273;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Listen({ answer, onAnswer }: Props<'listen'>) {
  const [began, setBegan] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [heard, setHeard] = useState<number[]>([]);
  const over = seconds >= FULL;
  useEffect(() => {
    if (began === null || over) return;
    const t = setInterval(() => setSeconds(Math.min(FULL, Math.floor((Date.now() - began) / 1000))), 250);
    return () => clearInterval(t);
  }, [began, over]);
  if (typeof answer === 'number') return <p className="listened">{answer === 0 ? 'No taps.' : `${answer} ${answer === 1 ? 'tap' : 'taps'}.`}</p>;
  if (began === null)
    return (
      <Dock>
      <button className="btn btn-primary" onClick={() => setBegan(Date.now())}>
        Begin
      </button>
      </Dock>
    );
  return (
    <div className="listen">
      <button className="listen-pad" disabled={over} aria-label="I heard something" onClick={() => setHeard((h) => [...h, seconds])}>
        {heard.map((at, i) => (
          <span key={i} className="sound" style={{ transform: `rotate(${(at % 60) * 6 + i}deg)` }} />
        ))}
        <span className="listen-clock">{clock(seconds)}</span>
        <span className="small">Tap when you hear something</span>
      </button>
      <Dock>
        <button className="btn btn-primary" onClick={() => onAnswer(heard.length)}>
          {over ? 'The end' : 'That’s enough'}
        </button>
      </Dock>
    </div>
  );
}
