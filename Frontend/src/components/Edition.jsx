import ResponsiveNav from './ResponsiveNav';
import { useTemplateScroll, scrollView } from './useTemplateScroll';
import { destination } from './links';
import ParticlePage from './ParticlePage';
import { useRef } from 'react';
import Workflow from './Workflow';
import Artwork from './Artwork';
import './edition.css';

export default function Edition(props) {
  return props.template.experience ? <ParticlePage {...props} /> : <OriginalEdition {...props} />;
}

function OriginalEdition({ template, values: v, mini = false }) {
  const root = useRef(null);
  useTemplateScroll(root,mini);
  const startup = !mini && template.category === 'SaaS & AI';
  const nav = v.nav.split(',').slice(0, 3);
  const jump = (i) => scrollView(root.current,{top:root.current.querySelectorAll('section,footer')[i]});
  const style = {
    background: v.background,
    color: v.ink,
    '--paper': v.background,
    '--ink': v.ink,
    '--accent': v.accent,
    '--radius': v.radius + 'px',
    '--scale': v.size,
    '--zoom': v.zoom,
    '--tilt': v.tilt + 'deg',
    '--duration': 6 / (v.speed || 1) + 's',
  };
  return (
    <div
      ref={root}
      style={style}
      className={'edition ' + v.font + (startup ? ' startup' : '') + (mini ? ' mini' : '')}
    >
      <div className={'cover ' + v.composition}>
        <header>
          <strong>
            <i />
            {v.brand}
          </strong>
          <ResponsiveNav mini={mini}>
            {nav.map((n, i) =>
              mini ? (
                <b key={i}>{n}</b>
              ) : (
                <button key={i} onClick={() => jump(i)}>
                  {n}
                </button>
              ),
            )}
          </ResponsiveNav>
        </header>
        <div className="lead">
          <div className="words">
            <small>{v.badge}</small>
            {mini ? <div className="mini-heading">{v.headline}</div> : <h1>{v.headline}</h1>}
            <p>{v.body}</p>
            {mini ? (
              <b className="action">{v.button} ↗</b>
            ) : (
              <button className="action" onClick={() => destination(v.ctaUrl)?location.assign(destination(v.ctaUrl)):jump(0)}>
                {v.button} ↓
              </button>
            )}
          </div>
          <div className="print">
            <div className={mini || !v.speed ? 'still' : v.motion}>
              <Artwork kind={template.artwork} values={v} />
            </div>
          </div>
        </div>
      </div>
      {!mini && (
        <>
          {startup ? (
            <Workflow root={root} kind={template.artwork} values={v} label={nav[0]} />
          ) : (
            <section>
              <small>01 / {nav[0]}</small>
              <div className="entries">
                {v.items
                  .split('|')
                  .filter((x) => x.trim())
                  .map((item, i) => (
                    <article key={i}>
                      <small>{String(i + 1).padStart(2, '0')}</small>
                      <h3>{item.trim()}</h3>
                    </article>
                  ))}
              </div>
            </section>
          )}
          <section>
            <small>02 / {nav[1]}</small>
            <h2>{v.title}</h2>
            <p>{v.story}</p>
          </section>
          <footer>
            <small>03 / {nav[2]}</small>
            <h2>{v.contact}</h2>
            <a className="action" href={'mailto:' + encodeURIComponent(v.email.trim()).replace(/%40/g, '@')}>
              {v.email} ↗
            </a>
            <button onClick={() => scrollView(root.current,{top:0})}>Back to top ↑</button>
          </footer>
        </>
      )}
    </div>
  );
}
