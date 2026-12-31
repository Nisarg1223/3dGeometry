import ResponsiveNav from './ResponsiveNav';
import { useTemplateScroll } from './useTemplateScroll';
import { destination } from './links';
import { useRef } from 'react';
import AnimatedText, { Counter, RotatingWords } from './AnimatedText';
import MotionHero from './MotionHero';
import './media.css';
import MediaStage from './MediaStage';

import Stage from '../three/Stage';
const buildKeyFor = (t, v) =>
  t.controls
    .filter((c) => !c.live)
    .map((c) => v[c.key])
    .join('|');

const clamp = (n) => Math.round(Math.max(-60, Math.min(60, n)) * 10) / 10;

export default function Scene({ template, values, onChange, onDragEnd, replay }) {
  const scroll = useRef(null);
  const progress = useTemplateScroll(scroll);
  const drag = useRef(null);
  const animated = (text) => (
    <AnimatedText text={text} effect={values.textMotion} speed={values.textSpeed} delay={values.textDelay} />
  );

  // Hold the text block with the cursor (or a finger) to move it.
  const start = (e) => {
    if (e.button !== 0 || ['INPUT', 'BUTTON', 'A'].includes(e.target.tagName)) return;
    const box = e.currentTarget.parentElement;
    const css = getComputedStyle(box);
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      textX: values.textX,
      textY: values.textY,
      w: box.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight),
      h: box.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    onChange({
      textX: clamp(d.textX + ((e.clientX - d.x) / d.w) * 100),
      textY: clamp(d.textY + ((e.clientY - d.y) / d.h) * 100),
    });
  };
  const stop = () => {
    if (!drag.current) return;
    drag.current = null;
    onDragEnd();
  };

  if (template.layout === 'hero')
    return (
      <MotionHero
        root={scroll}
        template={template}
        v={values}
        replay={replay}
        drag={{ onPointerDown: start, onPointerMove: move, onPointerUp: stop, onPointerCancel: stop }}
      >
        <Stage
          progress={progress}
          id={template.id}
          values={values}
          buildKey={buildKeyFor(template, values)}
        />
      </MotionHero>
    );

  return (
    <div ref={scroll} data-stage-scroll="sticky" tabIndex={0} aria-label={template.name}>
      <div
        className={`tpl tpl-${template.id} layout-${template.layout}`}
        style={{
          '--bg': values.background,
          '--frame': template.frame,
          '--accent': values.accent,
          ...(template.layout === 'media' && { background: values.background, color: values.textColor }),
        }}
      >
        {template.layout === 'media' ? (
          <MediaStage design={template.id} values={values} />
        ) : (
          <Stage
            progress={progress}
            id={template.id}
            values={values}
            buildKey={buildKeyFor(template, values)}
          />
        )}
        {template.layout === 'media' && values.note && <div className="note">{values.note}</div>}
        <header className="tpl-head">
          <strong>{values.brand}</strong>
          <ResponsiveNav>
            {values.nav.split(',').map((n, i) =>
              destination((values.navUrls || '').split(',')[i]) ? (
                <a key={i} href={destination((values.navUrls || '').split(',')[i])}>
                  {n.trim()}
                </a>
              ) : (
                <span key={i}>{n.trim()}</span>
              ),
            )}
          </ResponsiveNav>
          {template.layout === 'media' && (
            <div className="tpl-actions">
              <a href={destination(values.ctaUrl) || 'mailto:'}>{values.button}</a>
            </div>
          )}
        </header>
        <div
          key={`${values.textMotion}-${values.textSpeed}-${values.textDelay}-${replay}`}
          className={`tpl-copy motion-${values.textMotion}`}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
          style={{
            translate: `${values.textX}cqw ${values.textY}cqh`,
            scale: String(values.textSize),
            color: values.textColor,
            animationDuration: `${(['float', 'pulse'].includes(values.textMotion) ? 4 : 1.2) / values.textSpeed}s`,
          }}
        >
          {template.layout === 'media' && values.badge && <span className="badge">{values.badge}</span>}
          {values.textMotion === 'counter' && <Counter speed={values.textSpeed} />}
          {values.textMotion === 'rotate' && (
            <RotatingWords words={values.loadingWords} speed={values.textSpeed} />
          )}
          <h1>{animated(values.headline)}</h1>
          <p>{animated(values.body)}</p>
          <button
            type="button"
            onClick={() =>
              window.location.assign(
                destination(values.ctaUrl) || 'mailto:?subject=' + encodeURIComponent(values.brand),
              )
            }
          >
            {values.button}
          </button>
        </div>
      </div>
    </div>
  );
}
