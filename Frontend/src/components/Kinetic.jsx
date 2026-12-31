import { useId, useRef, useState } from 'react';
import { useTemplateScroll, scrollView } from './useTemplateScroll';
import { destination } from './links';
import './kinetic.css';

const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
function Drawing({ id }) {
  const key = useId().replace(/[^a-z0-9]/gi, '');
  const gradient = 'url(#' + key + ')';
  return (
    <svg viewBox="-260 -260 520 520" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={key} x2="90%" y2="80%">
          <stop stopColor="var(--hot)" />
          <stop offset=".55" stopColor="var(--sun)" />
          <stop offset="1" stopColor="var(--hot)" />
        </linearGradient>
      </defs>
      {id === 'strata' && (
        <>
          <circle cx="60" cy="-85" r="133" fill={gradient} />
          <g stroke="currentColor" strokeWidth=".65" opacity=".55">
            <path d="M-248 0H248M0 -248V248" />
            <circle r="227" strokeDasharray="3 8" />
          </g>
          <g className="k-float">
            {series(50, (i) => (
              <path
                key={i}
                fill="var(--paper)"
                stroke="currentColor"
                strokeWidth="1.35"
                d={
                  series(120, (j) => {
                    const a = (j * Math.PI) / 60,
                      r =
                        (212 - i * 3.88) *
                        (1 +
                          0.09 * Math.sin(5 * a + i * 0.04) +
                          0.07 * Math.cos(3 * a - i * 0.08) +
                          0.035 * Math.sin(11 * a));
                    return (
                      (j ? 'L' : 'M') +
                      (r * Math.cos(a) - i * 0.64).toFixed(1) +
                      ' ' +
                      (r * 0.49 * Math.sin(a) + 87 - i * 4.18).toFixed(1)
                    );
                  }).join('') + 'Z'
                }
              />
            ))}
          </g>
          <path
            stroke="var(--hot)"
            strokeWidth="2"
            strokeDasharray="5 4"
            d="M-32 -115Q96 -80 35 -15T78 90L120 150"
          />
          <circle cx="-32" cy="-115" r="7" fill="var(--hot)" />
        </>
      )}
      {id === 'phono' && (
        <g className="k-spin">
          <circle r="244" fill="#151414" />
          {series(61, (i) => (
            <circle key={i} r={97 + i * 2.34} stroke={i % 12 ? '#393734' : '#76716a'} strokeWidth=".9" />
          ))}
          <path d="M-9 -242L72 -232L0 0L-72 232L9 242Z" fill="#fff" opacity=".09" />
          <circle r="91" fill={gradient} />
          <path d="M-87 0A87 87 0 0 0 87 0Z" fill="var(--paper)" />
          {series(12, (i) => (
            <rect
              key={i}
              transform={'rotate(' + i * 30 + ')'}
              x="-4"
              y="-77"
              width="8"
              height="38"
              fill="currentColor"
            />
          ))}
          <circle r="13" fill="#141212" />
          <circle r="6" fill="#fff" />
        </g>
      )}
      {id === 'tessera' &&
        series(16, (i) => (
          <g
            key={i}
            transform={'translate(' + ((i % 4) - 1.5) * 116 + ' ' + (Math.floor(i / 4) - 1.5) * 116 + ')'}
          >
            <g className="k-tile" style={{ animationDelay: -i * 0.47 + 's' }}>
              <rect
                x="-57"
                y="-57"
                width="114"
                height="114"
                fill={['var(--sun)', 'var(--hot)', 'currentColor'][i % 3]}
              />
              <path
                d={i % 2 ? 'M-57 -57A114 114 0 0 1 57 57H-57Z' : 'M0 -57A57 57 0 1 0 0 57A57 57 0 1 0 0 -57'}
                fill={['var(--hot)', 'var(--paper)', 'var(--sun)'][i % 3]}
              />
              <circle r={i % 2 ? 13 : 23} fill={i % 2 ? 'currentColor' : 'var(--paper)'} />
            </g>
          </g>
        ))}
      {id === 'parallax-lab' && (
        <g stroke={gradient}>
          <circle r="201" strokeDasharray="2 7" strokeWidth="8" />
          <g transform="rotate(24)">
            {series(15, (i) => (
              <g key={i} opacity=".65">
                <ellipse rx={10 + i * 11} ry="173" />
                <ellipse cy={(i - 7) * 22} rx={Math.sqrt(173 ** 2 - ((i - 7) * 22) ** 2)} ry="10" />
              </g>
            ))}
          </g>
          {series(3, (i) => (
            <g key={i} transform={'rotate(' + (i * 60 - 17) + ')'}>
              <ellipse rx="245" ry="72" />
              <g transform="scale(1 .294)">
                <g className="k-spin" style={{ animationDelay: -3 * i + 's' }}>
                  <circle cx="245" r="9" transform="scale(1 3.4)" fill="var(--hot)" />
                </g>
              </g>
            </g>
          ))}
        </g>
      )}
      {id === 'fleur' && (
        <g className="k-spin">
          {series(48, (i) => (
            <path
              key={i}
              transform={'rotate(' + i * 7.5 + ')'}
              d="M0 -22 Q-96 -115 0 -242 Q84 -120 0 -22L0 -223Z"
              stroke={gradient}
              fill={gradient}
              fillOpacity=".13"
            />
          ))}
          <circle r="22" fill="var(--sun)" />
        </g>
      )}
    </svg>
  );
}
export default function Kinetic({ template, values: v }) {
  const root = useRef(null),
    details = useRef(null);
  const [active, set] = useState(0);
  useTemplateScroll(root);
  const go = (top) => scrollView(root.current, { top });
  const link =
    destination(v.ctaUrl) || (v.email ? 'mailto:' + encodeURIComponent(v.email).replace('%40', '@') : '');
  return (
    <div
      ref={root}
      className={'kinetic k-' + template.id}
      data-stage-scroll=""
      style={{
        '--paper': v.background,
        '--ink': v.ink,
        '--hot': v.accent,
        '--sun': v.highlight,
        '--size': v.size,
        '--zoom': v.zoom,
        '--tempo': Math.max(0.01, v.speed),
        '--play': v.speed ? 'running' : 'paused',
      }}
    >
      <div className="k-intro">
        <header>
          <strong>{v.brand}</strong>
          <small>{v.badge}</small>
        </header>
        <div className="k-hero">
          <div className="k-copy">
            <h1>{v.headline}</h1>
            <p>{v.body}</p>
            <button onClick={() => go(details.current)}>{v.button} ↓</button>
          </div>
          <div className="k-drawing">
            <Drawing id={template.id} />
          </div>
        </div>
      </div>
      <section ref={details}>
        <h2>{v.title}</h2>
        <div className="k-list">
          {v.items.split('|').map((item, i) => (
            <div key={i}>
              <button aria-expanded={active === i} onClick={() => set(active === i ? -1 : i)}>
                <small>{String(i + 1).padStart(2, '0')}</small>
                {item}
                <b>{active === i ? '−' : '+'}</b>
              </button>
              {active === i && <p>{v.notes.split('|')[i]}</p>}
            </div>
          ))}
        </div>
      </section>
      <footer>
        {link ? <a href={link}>{v.contact} ↗</a> : <button onClick={() => go(0)}>{v.brand} ↑</button>}
        <button onClick={() => go(0)}>Back to top ↑</button>
      </footer>
    </div>
  );
}
