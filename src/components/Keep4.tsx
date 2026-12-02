'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, Pencil, Play, Plus, RotateCcw, Undo2, X } from 'lucide-react';
import { canCall, deal, makeCall, tally, HALF, TOTAL, type Call, type Item, type Keep4Game } from '@/lib/keep4';
import { Welcome, buzz, newId, useStored } from './Party';
import css from './Party.module.css';

const STORE = 'keep4-v2';
const FLY = 300; // the card flies to its pile before the next one is dealt

interface Saved { items: Item[]; game: Keep4Game | null }
const valid = (s: Saved) => Array.isArray(s?.items) && (s.game === null || (Array.isArray(s.game.order) && Array.isArray(s.game.calls)));

export default function Keep4() {
  const [saved, setSaved] = useStored<Saved>(STORE, { items: [], game: null }, valid);
  const [stage, setStage] = useState<'welcome' | 'leaving' | 'setup'>(saved.game ? 'setup' : 'welcome');
  const logoRef = useRef<HTMLDivElement>(null);
  const { items, game } = saved;
  const start = () => setSaved((s) => ({ ...s, game: deal(s.items) }));

  if (!game || items.length !== TOTAL) {
    return (
      <>
        {stage !== 'welcome' && (
          <Setup
            logoRef={logoRef}
            items={items}
            onBack={() => setStage('welcome')}
            onItems={(update) => setSaved((s) => ({ ...s, items: update(s.items) }))}
            onStart={start}
          />
        )}
        {stage !== 'setup' && (
          <Welcome
            theme={css.keep}
            title="Keep 4"
            art={(ref) => <KeepArt svgRef={ref} />}
            logoRef={logoRef}
            leaving={stage === 'leaving'}
            onStart={() => setStage('leaving')}
            onGone={() => setStage('setup')}
          />
        )}
      </>
    );
  }

  return (
    <Game
      items={items}
      game={game}
      onGame={(update) => setSaved((s) => (s.game ? { ...s, game: update(s.game) } : s))}
      onEdit={() => { setStage('setup'); setSaved((s) => ({ ...s, game: null })); }}
      onAgain={start}
    />
  );
}

/* ───────────────────────── Start screen art ───────────────────────── */

function KeepArt({ svgRef }: { svgRef: RefObject<SVGSVGElement | null> }) {
  const kept = [[22, 96], [146, 76], [84, 250], [208, 230]];
  return (
    <svg ref={svgRef} viewBox="0 0 390 600" preserveAspectRatio="xMinYMid meet" style={{ width: '100%', height: '100%' }} aria-hidden="true">
      <g opacity="0.35" fill="#fff">
        <rect x="226" y="372" width="120" height="164" rx="26" transform="rotate(24 286 454)" />
        <rect x="150" y="430" width="120" height="164" rx="26" transform="rotate(-18 210 512)" />
        <rect x="290" y="250" width="120" height="164" rx="26" transform="rotate(38 350 332)" />
        <rect x="40" y="440" width="120" height="164" rx="26" transform="rotate(12 100 522)" />
      </g>
      <g transform="rotate(-8 195 200)">
        {kept.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y + 8} width="112" height="152" rx="24" fill="#d9a93a" />
            <rect x={x} y={y} width="112" height="152" rx="24" fill="#ffd166" />
            <path d={`M${x + 36} ${y + 76}l14 14 26-30`} fill="none" stroke="#6a1d4c" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/* ───────────────────────── Setup ───────────────────────── */

function Setup({ logoRef, items, onBack, onItems, onStart }: {
  logoRef: RefObject<HTMLDivElement | null>;
  items: Item[];
  onBack: () => void;
  onItems: (update: (i: Item[]) => Item[]) => void;
  onStart: () => void;
}) {
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const full = items.length >= TOTAL;

  const add = () => {
    const clean = name.trim();
    if (!clean || full) return;
    onItems((list) => (list.length >= TOTAL ? list : [...list, { id: newId(), name: clean }]));
    setName('');
    inputRef.current?.focus();
  };

  return (
    <div className={`${css.screen} ${css.keep}`}>
      <div className={`${css.frame} ${css.setupGrid}`}>
        <header className={css.top}>
          <button className={css.icon} aria-label="Back" onClick={onBack}><ChevronLeft size={24} /></button>
        </header>

        <div className={css.logo}><span ref={logoRef}>Keep 4</span></div>

        <form className={css.add} onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={full ? 'All 8 in' : 'Add one'}
            aria-label="Add one"
            maxLength={30}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            disabled={full}
          />
          <button type="submit" aria-label="Add" disabled={!name.trim() || full}><Plus size={24} strokeWidth={3} /></button>
        </form>

        <div className={`${css.grid} ${css.scroll}`}>
          {items.map((it) => (
            <div key={it.id} className={css.tile}>
              <span>{it.name}</span>
              <button aria-label={`Remove ${it.name}`} onClick={() => onItems((list) => list.filter((x) => x.id !== it.id))}><X size={18} /></button>
            </div>
          ))}
          {Array.from({ length: TOTAL - items.length }, (_, i) => <div key={`e${i}`} className={css.empty} aria-hidden />)}
        </div>

        <footer className={css.foot}>
          <button className={css.primary} disabled={!full} onClick={() => { buzz([12, 50, 12]); onStart(); }}>
            <Play size={22} fill="currentColor" />Start{!full && <small>{items.length}/{TOTAL}</small>}
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ───────────────────────── Game ───────────────────────── */

function Game({ items, game, onGame, onEdit, onAgain }: {
  items: Item[];
  game: Keep4Game;
  onGame: (update: (g: Keep4Game) => Keep4Game) => void;
  onEdit: () => void;
  onAgain: () => void;
}) {
  const [flying, setFlying] = useState<Call | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { kept, cut, next, done } = tally(items, game);

  const call = (c: Call) => {
    if (flying || !canCall(items, game, c)) return;
    buzz(c === 'keep' ? [10, 40, 20] : 25);
    setFlying(c);
    timer.current = setTimeout(() => {
      setFlying(null);
      onGame((g) => makeCall(items, g, c));
    }, FLY);
  };
  const undo = () => {
    clearTimeout(timer.current);
    setFlying(null);
    onGame((g) => ({ ...g, calls: g.calls.slice(0, -1) }));
  };

  if (done) return <Result kept={kept} cut={cut} onUndo={undo} onEdit={onEdit} onAgain={onAgain} />;

  const pills = (list: Item[], kind: 'kept' | 'cut') =>
    Array.from({ length: HALF }, (_, i) =>
      list[i]
        ? <span key={list[i].id} className={`${css.pill} ${css[kind]}`}><span>{list[i].name}</span></span>
        : <span key={`o${i}`} className={`${css.pill} ${css.open} ${kind === 'kept' ? css.gold2 : ''}`} aria-hidden />,
    );

  return (
    <div className={`${css.screen} ${css.keep}`}>
      <div className={`${css.frame} ${css.revealGrid}`}>
        <header className={css.top}>
          <button className={css.icon} aria-label="End game" onClick={() => (game.calls.length ? setLeaving(true) : onEdit())}><X size={22} /></button>
          <span className={css.label} aria-label={`${game.calls.length + 1} of ${TOTAL}`}>{game.calls.length + 1}<i> / {TOTAL}</i></span>
          <button className={css.icon} aria-label="Undo" disabled={!game.calls.length} onClick={undo}><Undo2 size={22} /></button>
        </header>

        <div className={css.rows}>
          <div className={css.row}>
            <Check size={22} strokeWidth={3} color="#ffd166" aria-label="Kept" />
            <div className={css.slots4}>{pills(kept, 'kept')}</div>
          </div>
          <div className={css.row}>
            <X size={22} strokeWidth={3} opacity={0.8} aria-label="Cut" />
            <div className={css.slots4}>{pills(cut, 'cut')}</div>
          </div>
        </div>

        <div className={css.stage} aria-live="polite">
          {next && (
            <div key={next.id} className={`${css.big} ${flying === 'keep' ? css.toKeep : flying === 'cut' ? css.toCut : ''}`}>
              <div>{next.name}</div>
            </div>
          )}
        </div>

        <div className={css.calls}>
          <button className={`${css.call} ${css.c}`} disabled={!canCall(items, game, 'cut')} onClick={() => call('cut')}>
            <X size={24} strokeWidth={3} />Cut
          </button>
          <button className={`${css.call} ${css.k}`} disabled={!canCall(items, game, 'keep')} onClick={() => call('keep')}>
            <Check size={24} strokeWidth={3} />Keep
          </button>
        </div>
      </div>

      {leaving && (
        <div className={css.veil} onClick={() => setLeaving(false)}>
          <div className={css.dialog} role="dialog" aria-modal="true" aria-label="End game?" onClick={(e) => e.stopPropagation()}>
            <b>End game?</b>
            <div>
              <button aria-label="Keep playing" autoFocus onClick={() => setLeaving(false)}><X size={26} /></button>
              <button aria-label="End game" className={css.yes} onClick={onEdit}><Check size={26} strokeWidth={3} /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Result ───────────────────────── */

function Result({ kept, cut, onUndo, onEdit, onAgain }: {
  kept: Item[];
  cut: Item[];
  onUndo: () => void;
  onEdit: () => void;
  onAgain: () => void;
}) {
  useEffect(() => { buzz([20, 50, 20, 50, 60]); }, []);
  return (
    <div className={`${css.screen} ${css.keep}`}>
      <div className={`${css.frame} ${css.resultGrid}`}>
        <header className={css.top}>
          <Link href="/" className={css.icon} aria-label="Home"><X size={22} /></Link>
          <button className={css.icon} aria-label="Undo" onClick={onUndo}><Undo2 size={22} /></button>
        </header>
        <div className={css.final}>
          {kept.map((k, i) => (
            <div key={k.id} className={css.keeper} style={{ animationDelay: `${i * 90}ms` }}>
              <Check size={28} strokeWidth={3} aria-hidden style={{ flex: 'none' }} />
              <span>{k.name}</span>
            </div>
          ))}
        </div>
        <div className={css.cutList} aria-label="Cut">
          {cut.map((c) => <span key={c.id}>{c.name}</span>)}
        </div>
        <footer className={css.foot}>
          <button className={css.soft} aria-label="Edit the list" onClick={onEdit}><Pencil size={24} /></button>
          <button className={css.primary} onClick={onAgain}><RotateCcw size={22} strokeWidth={2.5} />Again</button>
        </footer>
      </div>
    </div>
  );
}
