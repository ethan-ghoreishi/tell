import { useEffect, useRef, useState } from 'react';
import { answerBack, keep, letGo, reword, saidAt, type Place, type Return } from './domain/engine';
import { FARES, type Idea, type Kept, type Open, type TellState } from './domain/types';
import { Options } from './steps';
import { store } from './store/store';
import { Discs } from './discs';
import { Dock, Inline, KeepIcon, Rich, toTop } from './ui';

// An idea comes back. The round that has just ended shared an idea with one
// played before; the player says which, or what made the difference, and only
// then are the two set side by side and the idea named.

export function Returning({ state, open, back, onNext }: { state: TellState; open: Open; back: Return; onNext: () => void }) {
  const { idea, here, there, ask, known } = back;
  const shown = ask === 'shown' || open.back !== undefined;
  const contrast = ask === 'contrast';
  // A new screen each time: asked, then answered.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else toTop();
  }, [shown]);

  const title = contrast ? (known ? 'Your Book has an idea about this.' : 'You’ve met this before. It went differently.') : 'You’ve met this before.';
  if (!shown)
    return (
      <article className="returning" aria-labelledby="back-title">
        <h1 className="title" id="back-title" tabIndex={-1}>
          {title}
        </h1>
        {contrast ? (
          <>
            {known && <p className="idea-line small-line">{idea.line}</p>}
            <Pair state={state} places={[there, here]} />
          </>
        ) : (
          <p className="prose">{ask === 'idea' ? 'An idea from your Book was at work in that round. Which one?' : 'What was going on in that round was also going on in an earlier one. Which?'}</p>
        )}
        {back.prompt && (
          <h2 className="prompt">
            <Inline text={back.prompt} />
          </h2>
        )}
        <Options label={back.prompt ?? title} options={back.options} onPick={(id) => store.update((s) => answerBack(s, open, id))} />
        <button className="btn btn-ghost show-me" onClick={() => store.update((s) => answerBack(s, open, ''))}>
          Show me
        </button>
      </article>
    );

  const picked = back.options.find((o) => o.id === open.back);
  return (
    <article className="returning" aria-labelledby="back-title">
      <Discs className="discs-hero" fares={[there.meeting.fares, here.meeting.fares]} />
      <h1 className="idea-line" id="back-title" tabIndex={-1}>
        {idea.line}
      </h1>
      {contrast ? (
        <div className="prose">
          <p className="idea-adds">{(here.meeting.ask ? here : there).meeting.adds}</p>
          {picked && (
            <p className="picked-line">
              You said: <Inline text={picked.text} />
            </p>
          )}
          {picked?.reply && (
            <p>
              <Inline text={picked.reply} />
            </p>
          )}
          <Rich text={back.reveal!} />
        </div>
      ) : (
        <>
          {picked && picked.id !== back.answer && (
            <p className="prose picked-line">
              {ask === 'idea' ? (
                <>You picked “{picked.text}” There may be something in that too.</>
              ) : (
                <>You picked another one, and there may be something in that too. This is the pair Tell had in mind.</>
              )}
            </p>
          )}
          <Pair state={state} places={[there, here]} adds />
        </>
      )}
      {back.also.length > 0 && (
        <p className="prose small">
          It also shares an idea with {back.also.map((p) => `“${p.round.title}”`).join(' and ')}. That’s in your Book.
        </p>
      )}
      <KeepRow idea={idea} kept={state.kept.find((k) => k.idea === idea.id)} />
      <Dock>
        <button className="btn btn-primary" onClick={onNext}>
          Next round
        </button>
      </Dock>
    </article>
  );
}

/** Two rounds side by side, with the player's own answers where they belong to the comparison. */
function Pair({ state, places, adds = false }: { state: TellState; places: Place[]; adds?: boolean }) {
  return (
    <ul className="pair">
      {places.map((p) => (
        <li key={p.round.id}>
          <PlaceText state={state} place={p} adds={adds} />
        </li>
      ))}
    </ul>
  );
}

export function PlaceText({ state, place, adds }: { state: TellState; place: Place; adds: boolean }) {
  const said = saidAt(state, place);
  return (
    <>
      <p className="place-title">{place.round.title}</p>
      <p>
        <Inline text={place.meeting.recap} />
      </p>
      {said && (
        <p className="said">
          You said: <Inline text={said} />
        </p>
      )}
      {adds && (
        <p className="adds">
          {place.meeting.fares !== 'holds' && <strong>{FARES[place.meeting.fares]}. </strong>}
          <Inline text={place.meeting.adds} />
        </p>
      )}
    </>
  );
}

/** Keeping an idea is one tap, and so is letting it go. Own words are there for whoever wants them. */
export function KeepRow({ idea, kept }: { idea: Pick<Idea, 'id' | 'line'>; kept?: Kept }) {
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <WordsEditor
        initial={kept?.words ?? idea.line}
        onSave={(text) => {
          store.update((s) => reword(s, idea, text, new Date()));
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  return (
    <div className="keep-row">
      <button
        className="btn btn-ghost"
        aria-pressed={!!kept}
        onClick={() => {
          if (!kept) store.update((s) => keep(s, idea, new Date()));
          else if (!kept.words || window.confirm('Let this idea go? Your own words for it go too.')) store.update((s) => letGo(s, idea.id));
        }}
      >
        <KeepIcon on={!!kept} />
        {kept ? 'Kept' : 'Keep'}
      </button>
      <button className="btn btn-ghost" onClick={() => setEditing(true)}>
        {kept?.words ? 'Edit my words' : 'In my words'}
      </button>
    </div>
  );
}

function WordsEditor({ initial, onSave, onCancel }: { initial: string; onSave: (text: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="words">
      <label className="sr-only" htmlFor="words">
        This idea in my own words
      </label>
      <textarea id="words" ref={ref} className="field" value={text} rows={4} maxLength={600} onChange={(e) => setText(e.target.value)} />
      <div className="keep-row">
        <button className="btn" onClick={() => onSave(text)}>
          Save
        </button>
        <button className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
