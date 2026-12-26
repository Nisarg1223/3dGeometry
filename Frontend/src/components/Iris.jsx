import { useEffect, useRef, useState } from 'react';
import LensStory from './LensStory';
import { createScrollModel } from '../three/scrollModels';
import { chapters as irisChapters } from '../templates/iris';
import './iris.css';

const irisLabels = ['35 MM', '05 GROUPS', '09 BLADES', '01 ASSEMBLY'];
const fields = [
  ['headline', 'body'],
  ['optics', 'opticsBody'],
  ['aperture', 'apertureBody'],
  ['focus', 'focusBody'],
];

export default function Iris(props) {
  return props.template.model ? <ModelStory {...props} /> : <LensStory {...props} />;
}

function ModelStory({ template, values: v }) {
  const { model: id, chapters = irisChapters, labels = irisLabels } = template;
  const scroll = useRef(null),
    host = useRef(null),
    api = useRef(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const el = scroll.current,
      box = host.current;
    const model = createScrollModel(box, id);
    if (!model) box.classList.add('schematic');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let settle,
      frame,
      values,
      progress = 0;
    function render() {
      frame = 0;
      if (!values) return;
      const p = Math.min(3, Math.max(0, (3 * el.scrollTop) / Math.max(1, el.scrollHeight - el.clientHeight)));
      progress = p;
      const active = Math.round(p);
      setStep(active);
      const phase = reduced.matches ? active : p;
      const delta = phase - active;
      el.style.setProperty('--reveal', String(Math.max(0.08, Math.min(1, (0.5 - Math.abs(delta)) * 4))));
      el.style.setProperty('--lift', -delta * 40 + 'px');
      clearTimeout(settle);
      settle = setTimeout(() => {
        el.style.setProperty('--reveal', 1);
        el.style.setProperty('--lift', '0px');
      }, 140);
      el.style.setProperty('--fraction', p / 3);
      el.style.setProperty('--turn', phase * 80 + 'deg');
      el.style.setProperty('--pupil', 1 - 0.68 * Math.max(0, 1 - Math.abs(phase - 2)));
      model?.draw(phase, values);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    function restore() {
      el.scrollTop = (progress / 3) * (el.scrollHeight - el.clientHeight);
    }
    const observer = new ResizeObserver(() => {
      model?.resize(box.clientWidth || 1, box.clientHeight || 1);
      restore();
      schedule();
    });
    observer.observe(box);
    observer.observe(el);
    el.addEventListener('scroll', schedule, { passive: true });
    reduced.addEventListener('change', schedule);
    api.current = {
      update(next) {
        // Show the chapter the user is editing without changing scroll on color edits.
        if (values) {
          const chapter = fields.findIndex((keys) => keys.some((k) => values[k] !== next[k]));
          const target =
            next.opening !== values.opening
              ? 2
              : next.separation !== values.separation
                ? 1
                : next.button !== values.button
                  ? 3
                  : chapter;
          if (target >= 0 && Math.abs(progress - target) > 0.01) this.go(target);
        }
        if (values && values.distance !== next.distance) restore();
        values = next;
        schedule();
      },
      go(i) {
        el.scrollTo({
          top: (i / 3) * (el.scrollHeight - el.clientHeight),
          behavior: reduced.matches ? 'instant' : 'smooth',
        });
      },
    };
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', schedule);
      reduced.removeEventListener('change', schedule);
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      model?.dispose();
      api.current = null;
    };
  }, [id]);
  useEffect(() => api.current.update(v), [v]);
  const go = (i) => api.current.go(i);
  const [heading, body] = fields[step];
  return (
    <div
      className="iris-scroll"
      ref={scroll}
      tabIndex={0}
      data-model={id}
      aria-label={template.name + ' scroll showcase'}
      style={{ '--base': v.background, '--type': v.ink, '--signal': v.accent, '--glass': v.coating }}
    >
      <div className="iris-frame">
        <header>
          <strong>
            <i />
            {v.brand}
          </strong>
          <small>{v.badge}</small>
        </header>
        <div className="iris-field">
          <div className="iris-stage" ref={host} aria-hidden="true" />
          <div className="iris-copy" aria-live="polite" aria-atomic="true">
            <small>
              0{step + 1} / {chapters[step]}
            </small>
            <h1>{v[heading]}</h1>
            <p>{v[body]}</p>
            <button onClick={() => go((step + 1) % 4)}>
              {step === 3 ? v.button : 'Scroll to explore'} <b>{step === 3 ? '↑' : '↓'}</b>
            </button>
          </div>
        </div>
        <footer>
          <nav aria-label="Showcase chapters">
            {chapters.map((name, i) => (
              <button
                aria-label={name}
                key={name}
                aria-current={i === step ? 'step' : undefined}
                onClick={() => go(i)}
              >
                0{i + 1} <em>{name}</em>
              </button>
            ))}
          </nav>
          <small>{labels[step]}</small>
        </footer>
      </div>
      <div aria-hidden="true" style={{ height: 300 * v.distance + '%' }} />
    </div>
  );
}
