import { useEffect, useRef, useState } from 'react';
import { launchStage } from '../three/launchStage';
import './launch.css';

function Arrow() {
  return (
    <svg
      width="1em"
      height="1em"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
      style={{ verticalAlign: 'middle' }}
    >
      <path d="M4 16 16 4 M5 4H16V15" />
    </svg>
  );
}
function Words({ text }) {
  return text.split(/\s+/).map((word, i) => (
    <span key={i} style={{ '--word': i }}>
      {word}{' '}
    </span>
  ));
}
export default function LaunchPage({ template, values: v }) {
  const scroll = useRef(),
    host = useRef(),
    api = useRef();
  const [step, setStep] = useState(0);
  const [turn, setTurn] = useState(0);
  const nav = v.nav.split(',').map((s) => s.trim());
  const items = Array.from(
    { length: 3 },
    (_, i) => v.items.split('|')[i]?.trim() || template.text.items.split('|')[i],
  );
  const notes = Array.from(
    { length: 3 },
    (_, i) => v.notes.split('|')[i]?.trim() || template.text.notes.split('|')[i],
  );
  const go = (i) => api.current.go(i);
  useEffect(() => {
    const el = scroll.current,
      box = host.current,
      media = matchMedia('(prefers-reduced-motion: reduce)');
    const stage = launchStage(box, template.id);
    box.classList.toggle('launch-fallback', !stage);
    let frame,
      settle,
      values,
      angle = 0,
      progress = 0,
      length = 1;
    function draw() {
      frame = 0;
      if (!values) return;
      progress = Math.max(0, Math.min(5, el.scrollTop / length));
      const active = Math.round(progress);
      setStep(active);
      const p = media.matches ? active : progress;
      const { x, y } = stage?.draw(p, values, angle, media.matches) || { x: 0.5, y: 0.45 };
      el.style.setProperty('--lx', x * 100 + '%');
      el.style.setProperty('--ly', y * 100 + '%');
      clearTimeout(settle);
      settle = setTimeout(() => {
        el.style.setProperty('--opacity', 1);
        el.style.setProperty('--progress-shift', '0px');
      }, 190);
      el.style.setProperty('--progress-shift', (active - p) * 48 + 'px');
      el.style.setProperty('--opacity', Math.max(0.16, Math.min(1, (0.54 - Math.abs(p - active)) * 5)));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function measure() {
      if (!values) return;
      length = el.clientHeight * values.travel;
      stage?.resize(box.clientWidth || 1, box.clientHeight || 1);
      el.scrollTop = progress * length;
      schedule();
    }
    const resize = new ResizeObserver(measure);
    resize.observe(box);
    el.addEventListener('scroll', schedule, { passive: true });
    media.addEventListener('change', schedule);
    api.current = {
      update(next, rotation) {
        const old = values;
        values = next;
        angle = rotation;
        if (!old || old.travel !== next.travel) measure();
        if (old) {
          const field = [
            'headline',
            'badge',
            'button',
            'body',
            'items',
            'notes',
            'title',
            'story',
            'contact',
            'email',
          ].find((k) => old[k] !== next[k]);
          if (field) {
            const part = ['notes', 'items'].includes(field);
            const i = part ? next[field].split('|').findIndex((s, i) => s !== old[field].split('|')[i]) : 0;
            this.go(
              part
                ? Math.min(4, 2 + Math.max(0, i))
                : ['contact', 'email'].includes(field)
                  ? 6
                  : ['story', 'title'].includes(field)
                    ? 5
                    : 0,
              true,
            );
          }
        }
        schedule();
      },
      go(i, instant = false) {
        el.scrollTo({
          top: i === 6 ? el.scrollHeight : i * length,
          behavior: instant || media.matches ? 'instant' : 'smooth',
        });
      },
    };
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', schedule);
      media.removeEventListener('change', schedule);
      resize.disconnect();
      stage?.dispose();
    };
  }, [template.id]);
  useEffect(() => api.current.update(v, turn), [v, turn]);
  const feature = step >= 2 && step <= 4;
  const field = step - 2;
  const heading = step === 0 ? v.headline : step === 5 ? v.title : items[field] || v.brand;
  const left = (v.composition !== 'reverse') !== [2, 4].includes(step);
  return (
    <div
      ref={scroll}
      className={'launch-page launch-' + v.font}
      tabIndex={0}
      aria-label={template.name + ' launch'}
      style={{
        '--paper': v.background,
        '--ink': v.ink,
        '--signal': v.signal,
        '--paint': v.primary || v.shell || v.liquid,
        '--size': v.size,
        '--radius': v.radius + 'px',
        '--length': 100 + 500 * v.travel + '%',
        '--fallback': 'url(/previews/' + template.id + '.jpg)',
      }}
    >
      <div className="launch-track">
        <article className="launch-stage" data-stop={step}>
          <div className="launch-print" aria-hidden="true">
            {v.brand}
          </div>
          <div ref={host} className="launch-object" aria-hidden="true" />
          <header>
            <button className="launch-logo" onClick={() => go(0)}>
              <i />
              {v.brand}
            </button>
            <nav>
              {[0, 1, 6].map((i, k) => (
                <button key={k} onClick={() => go(i)}>
                  {nav[k] || ['Overview', 'Features', 'Contact'][k]}
                  {k === 2 && <Arrow />}
                </button>
              ))}
            </nav>
          </header>
          {step === 1 ? (
            <section className="launch-overview">
              <h2>
                <Words text={v.badge} />
              </h2>
              <div>
                {items.slice(0, 3).map((name, i) => (
                  <button key={i} onClick={() => go(i + 2)}>
                    <small>0{i + 1}</small>
                    {name} <Arrow />
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section key={step} aria-live="polite" className={'launch-copy ' + (left ? 'left' : 'right')}>
              <small>
                {feature
                  ? '0' + (step - 1) + '  /  ' + v.brand
                  : step === 5
                    ? '360°  /  ' + v.brand
                    : v.badge}
              </small>
              <h1 style={{ '--letters': Math.max(...heading.split(/\s+/).map((s) => s.length)) }}>
                <Words text={heading} />
              </h1>
              <p>{feature ? notes[field] : step === 5 ? v.story : v.body}</p>
              {step === 5 ? (
                <label>
                  Rotate product <output>{turn}°</output>
                  <input
                    aria-label="Rotate product"
                    type="range"
                    min="-180"
                    max="180"
                    value={turn}
                    onChange={(e) => setTurn(+e.target.value)}
                  />
                </label>
              ) : null}
              <button className="launch-action" onClick={() => go(step + 1)}>
                {step === 0
                  ? v.button
                  : step === 5
                    ? v.contact
                    : step === 4
                      ? 'Inspect in 3D'
                      : items[field + 1]}{' '}
                <b>↓</b>
              </button>
            </section>
          )}
          <div className="launch-rail">
            <small>0{step + 1} / 06</small>
            <div>
              {[v.headline, v.badge, ...items.slice(0, 3), v.title].map((name, i) => (
                <button
                  key={i}
                  aria-label={name}
                  aria-current={i === step ? 'step' : undefined}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <button onClick={() => go(step + 1)} aria-label="Scroll down">
              ↓
            </button>
          </div>
        </article>
      </div>
      <footer>
        <div>
          <div>
            <small>{v.badge}</small>
            <h2>{v.contact}</h2>
            <a href={'mailto:' + v.email + '?subject=' + encodeURIComponent(v.brand)}>
              {v.email} <Arrow />
            </a>
          </div>
          <nav>
            <button onClick={() => go(0)}>{nav[0] || 'Overview'}</button>
            <button onClick={() => go(1)}>{nav[1] || 'Features'}</button>
            <button onClick={() => go(5)}>360° view</button>
          </nav>
          <button
            className="launch-top"
            onClick={() => {
              setTurn(0);
              go(0);
            }}
            aria-label="Back to top"
          >
            ↑
          </button>
        </div>
        <strong>{v.brand}</strong>
        <div>
          <small>
            © {new Date().getFullYear()} {v.brand}
          </small>
          <button
            onClick={() => {
              setTurn(0);
              go(0);
            }}
          >
            Replay launch ↑
          </button>
        </div>
      </footer>
    </div>
  );
}
