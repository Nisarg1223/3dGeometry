import ResponsiveNav from './ResponsiveNav';
import { useTemplateScroll, scrollView } from './useTemplateScroll';
import { destination } from './links';
import { useEffect, useRef, useState } from 'react';
import LensStory from './LensStory';
import { createScrollModel } from '../three/scrollModels';
import ProductScenes from './ProductScenes';
import './product.css';
import './iris.css';

const specs = {
  vela: {
    action: 'Track orbit',
    unit: '°',
    max: 360,
    initial: 0,
    points: [0, 1, 2],
    tags: ['Solar cells', 'Receiver', 'Wing hinge'],
  },
  pulsepad: {
    action: 'Press a key',
    initial: -1,
    points: [0, 16, 17],
    tags: ['Keycap', 'Cross stem', 'Switch plate'],
  },
  solenne: {
    action: 'Dimmer',
    unit: '%',
    max: 100,
    initial: 0.55,
    points: [0, 1, 2],
    tags: ['Outer shade', 'Opal globe', 'Inner shade'],
  },
  gimbal: {
    action: 'Bank',
    unit: '°',
    max: 180,
    initial: 0,
    points: [0, 1, 2],
    tags: ['Outer pivot', 'Middle pivot', 'Inner pivot'],
  },
  vectorfx: {
    action: 'Throttle',
    unit: '%',
    max: 100,
    initial: 0.6,
    points: [0, 1, 2],
    tags: ['Inlet lip', 'Fan hub', 'Exhaust'],
  },
};
const pad = (n) => String(n).padStart(2, '0');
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
  const { model: id, chapters, labels } = template;
  const scroll = useRef(null),
    host = useRef(null),
    api = useRef(null);
  const [step, setStep] = useState(0);
  const spec = specs[id];
  const [action, setAction] = useState(spec.initial);
  const [part, setPart] = useState(0);
  const notes = v.notes.split('|');
  useTemplateScroll(scroll);
  useEffect(() => {
    const el = scroll.current,
      box = host.current;
    const model = createScrollModel(box, id);
    if (!model) box.classList.add('no-model');
    const dots = box.querySelectorAll('.p-pin');
    const keys = box.querySelectorAll('.pad-key');
    let input = specs[id].initial;
    let lastPart = -1;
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
      // Hold the exploded pose while scroll advances through the three pins.
      const pose = p < 0.82 ? p / 0.82 : p < 1.39 ? 1 : p < 2 ? 1 + (p - 1.39) / 0.61 : p;
      const active = Math.round(pose);
      const selected = p < 1.06 ? 0 : p < 1.25 ? 1 : 2;
      if (lastPart !== selected) {
        setPart(selected);
        lastPart = selected;
      }
      setStep(active);
      const phase = reduced.matches ? active : pose;
      const css = (name, value) => el.style.setProperty('--' + name, value);
      css('phase', phase);
      css('nightfall', Math.min(1, phase / 2.25));
      css('orbit', phase * 54 + input * 360 + 'deg');
      css('final', Math.max(0, phase - 2));
      css('power', input);
      css('stream', Math.max(0, phase - 1.88) * 270 + input * 260);
      css('pins', Math.max(0, 1 - Math.abs(phase - 1) * 2.3));
      if (id === 'pulsepad')
        box.parentElement
          .querySelectorAll('.pulse-meter i')
          .forEach(
            (bar, i) =>
              (bar.style.height = 12 + 83 * Math.pow(Math.cos(i * 0.36 - phase * 6 - input * 0.22), 4) + '%'),
          );
      const delta = phase - active;
      el.style.setProperty('--reveal', String(Math.max(0.08, Math.min(1, (0.5 - Math.abs(delta)) * 4))));
      el.style.setProperty('--lift', -delta * 40 + 'px');
      clearTimeout(settle);
      settle = setTimeout(() => {
        el.style.setProperty('--reveal', 1);
        el.style.setProperty('--lift', '0px');
      }, 140);
      css('flow-time', 1.4 / (0.16 + input) + 's');
      const points = model?.draw(phase, { ...values, action: input });
      if (!points) return;
      const place = (node, [x, y]) => {
        node.style.left = x + '%';
        node.style.top = y + '%';
      };
      dots.forEach((dot, i) => place(dot, points[specs[id].points[i]]));
      keys.forEach((key, i) => place(key, points[i]));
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
      input(value) {
        input = value;
        schedule();
      },
      update(next) {
        // Show the chapter the user is editing without changing scroll on color edits.
        if (values) {
          const chapter = fields.findIndex((keys) => keys.some((k) => values[k] !== next[k]));
          const target =
            next.opening !== values.opening
              ? 2
              : next.separation !== values.separation || next.notes !== values.notes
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
        scrollView(el, {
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
  useEffect(() => api.current.input(action), [action]);
  const go = (i) => api.current.go(i);
  const [heading, body] = fields[step];
  return (
    <div
      ref={scroll}
      className={'product-scroll ' + id}
      tabIndex={0}
      aria-label={template.name + ' scroll showcase'}
      style={{
        '--fallback': 'url(/previews/' + id + '.jpg)',
        '--paper': v.background,
        '--ink': v.ink,
        '--spot': v.accent,
        '--finish': v.coating,
      }}
    >
      <article className="product-screen" data-step={step}>
        <ProductScenes id={id} />
        <header>
          <strong>{v.brand}</strong>
          <small>{v.badge}</small>
          <ResponsiveNav variant="chapter-links">
            {chapters.map((name, i) => (
              <button type="button" key={i} onClick={() => go(i)}>
                {name}
              </button>
            ))}
          </ResponsiveNav>
        </header>
        <nav aria-label="Showcase chapters">
          {chapters.map((chapter, i) => (
            <button
              key={chapter}
              onClick={() => go(i)}
              aria-label={chapter}
              aria-current={step === i ? 'step' : undefined}
            >
              {pad(i + 1)} <span>{chapter}</span>
            </button>
          ))}
        </nav>
        <div className="product-model" ref={host}>
          {spec.tags.map((tag, i) => (
            <button
              className="p-pin"
              key={tag}
              inert={step !== 1}
              aria-pressed={part === i}
              aria-label={tag}
              title={tag}
              onClick={() => setPart(i)}
            >
              {i + 1}
            </button>
          ))}
          {id === 'pulsepad' &&
            Array.from({ length: 16 }, (_, i) => (
              <button
                key={i}
                className="pad-key"
                aria-label={'Key ' + pad(i + 1)}
                aria-pressed={action === i}
                inert={step !== 3}
                onClick={() => setAction(action === i ? -1 : i)}
              />
            ))}
        </div>
        <section aria-live="polite" className="product-text">
          <small>{labels[step]}</small>
          <h1>{v[heading]}</h1>
          <p>{v[body]}</p>
          {step === 1 && (
            <div className="part-key">
              <div>
                {spec.tags.map((tag, i) => (
                  <button key={tag} aria-pressed={part === i} onClick={() => setPart(i)}>
                    {i + 1} {tag}
                  </button>
                ))}
              </div>
              <p key={part}>{notes[part]}</p>
            </div>
          )}
          {step === 3 &&
            (id === 'pulsepad' ? (
              <output>
                {action < 0
                  ? 'Select a key on the pad'
                  : 'KEY ' +
                    pad(action + 1) +
                    '  /  R' +
                    (Math.floor(action / 4) + 1) +
                    ' C' +
                    ((action % 4) + 1)}
              </output>
            ) : (
              <div className="model-control" role="group" aria-label={spec.action}>
                <span>{spec.action}</span>
                <button
                  aria-label={'Decrease ' + spec.action}
                  disabled={action <= 0}
                  onClick={() => setAction((a) => Math.max(0, a - 0.05))}
                >
                  −
                </button>
                <output>
                  {Math.round(action * spec.max)}
                  {spec.unit}
                </output>
                <button
                  aria-label={'Increase ' + spec.action}
                  disabled={action >= 1}
                  onClick={() => setAction((a) => Math.min(1, a + 0.05))}
                >
                  +
                </button>
              </div>
            ))}
          <button
            className="advance"
            onClick={() =>
              step === 3 && destination(v.ctaUrl)
                ? location.assign(destination(v.ctaUrl))
                : go((step + 1) % 4)
            }
          >
            {step === 3 ? v.button : chapters[step + 1]} {step === 3 ? '↺' : '↓'}
          </button>
        </section>
      </article>
      <div aria-hidden="true" style={{ height: 520 * v.distance + '%' }} />
    </div>
  );
}
