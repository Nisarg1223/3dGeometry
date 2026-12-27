import { destination } from './links';
import { useRef, useEffect, useState } from 'react';
import { mountScene } from './particleScene';
import './particles.css';

function Features({ kind, v }) {
  const [index, set] = useState(0);
  const items = v.items.split('|').map((x) => x.trim());
  const notes = v.notes.split('|');
  const active = Math.min(index, items.length - 1);
  const label = (i) => (
    <>
      <small>0{i + 1}</small> {items[i]}
    </>
  );
  const options = items.map((name, i) => (
    <button key={i} aria-pressed={active === i} onClick={() => set(i)}>
      {label(i)}
      {(kind === 'canopy' || (kind === 'petal' && i === active)) && <p>{notes[i]}</p>}
    </button>
  ));
  return (
    <div className="p-options">
      {kind === 'dune' ? (
        <>
          <button aria-label="Previous" onClick={() => set((active + items.length - 1) % items.length)}>
            ←
          </button>
          <div aria-live="polite">
            {label(active)}
            <p>{notes[active]}</p>
          </div>
          <button aria-label="Next" onClick={() => set((active + 1) % items.length)}>
            →
          </button>
        </>
      ) : (
        <>
          {kind === 'lunar' && (
            <input
              aria-label="Release checkpoint"
              type="range"
              min="0"
              max={items.length - 1}
              value={active}
              onChange={(e) => set(+e.target.value)}
            />
          )}
          {options}
          {['pulse', 'lunar'].includes(kind) && <p aria-live="polite">{notes[active]}</p>}
        </>
      )}
    </div>
  );
}

export default function ParticlePage({ template, values: v, mini }) {
  const root = useRef(),
    canvas = useRef(),
    progress = useRef(0);
  const [detail, set] = useState(false);
  const kind = template.experience;
  const nav = v.nav.split(',');
  useEffect(() => mountScene(canvas.current, template, v, mini, progress), [template, v, mini]);
  useEffect(() => {
    if (mini) return;
    const el = root.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    function sync() {
      const p = Math.min(1, Math.max(0, el.scrollTop / (el.clientHeight * v.travel)));
      progress.current = media.matches ? Number(p >= 0.5) : p;
      set(p >= 0.5);
      el.style.setProperty('--fade', media.matches ? 1 : Math.min(1, Math.abs(p - 0.5) * 3));
    }
    const resize = new ResizeObserver(sync);
    resize.observe(el);
    sync();
    el.addEventListener('scroll', sync);
    media.addEventListener('change', sync);
    return () => {
      resize.disconnect();
      el.removeEventListener('scroll', sync);
      media.removeEventListener('change', sync);
    };
  }, [mini, v.travel]);
  function go(i) {
    const el = root.current;
    el.scrollTo({
      top: [0, el.clientHeight * v.travel, el.scrollHeight][i],
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  const Button = mini ? 'div' : 'button';
  return (
    <div
      ref={root}
      className={'p-page ' + kind + (mini ? ' p-mini' : '')}
      style={{
        '--paper': v.background,
        '--type': v.ink,
        '--spark': v.accent,
        '--pop': v.highlight,
        '--size': v.size + 'cqw',
        '--length': (1 + v.travel) * 100 + '%',
        '--family': {
          sans: 'Arial, sans-serif',
          mono: 'monospace',
          serif: 'Georgia, serif',
          display: 'Impact, Arial, sans-serif',
          italic: 'Georgia, serif',
        }[v.font],
        '--style': v.font === 'italic' ? 'italic' : 'normal',
        '--weight': v.font === 'display' ? 900 : 400,
      }}
    >
      <div className="p-track">
        <div className="p-stage">
          <canvas ref={canvas} aria-hidden="true" />
          <div className="p-top">
            <Button className="p-logo" onClick={() => go(0)}>
              <b>{{ petal: '✽', canopy: '✴︎', lunar: '☽', pulse: '≋', dune: '◩' }[kind]}</b> {v.brand}
            </Button>
            <div className="p-nav">
              {nav.slice(0, 3).map((x, i) => (
                <Button key={i} onClick={() => go(i)}>
                  {x} {i === 2 ? '↗' : ''}
                </Button>
              ))}
            </div>
          </div>
          <div className="p-hero" inert={detail}>
            <div className="p-heading">
              <small>{v.badge}</small>
              <h1>{v.headline}</h1>
            </div>
            <div className="p-intro">
              <p>{v.body}</p>
              <Button className="p-cta" onClick={() => go(1)}>
                {v.button}&emsp;↓
              </Button>
            </div>
          </div>
          {!mini && (
            <div className="p-details" inert={!detail}>
              <div>
                <h2>{v.title}</h2>
                <p>{v.story}</p>
              </div>
              <Features kind={kind} v={v} />
            </div>
          )}
        </div>
      </div>
      {!mini && (
        <div className="p-end">
          <h2>{v.contact}</h2>
          <a className="p-cta" href={destination(v.ctaUrl)||'mailto:'+v.email}>
            {v.email}&emsp;↗
          </a>
          <button onClick={() => go(0)}>↑ {nav[0]}</button>
        </div>
      )}
    </div>
  );
}
