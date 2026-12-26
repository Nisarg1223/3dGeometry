import { useEffect, useRef, useState } from 'react';
import WorkflowGraphic from './WorkflowGraphic';
import { workflows } from '../templates/workflows';
import './workflow.css';

const clamp = (n) => Math.min(1, Math.max(0, n));
export default function Workflow({ kind, values: v, label, root }) {
  const track = useRef(null);
  const [progress, setProgress] = useState(0);
  const steps = v.items
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!steps.length) steps.push(v.brand);
  const count = steps.length;
  const notes = v.notes.split('|');
  const active = Math.round(progress * (count - 1));
  const [diagram] = workflows[kind];
  useEffect(() => {
    const page = root.current,
      el = track.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    function measure() {
      frame = 0;
      const offset = page.getBoundingClientRect().top - el.getBoundingClientRect().top;
      const travel = el.offsetHeight - page.clientHeight;
      const ratio = clamp(offset / Math.max(1, travel));
      const reduced = media.matches;
      setProgress(reduced && count > 1 ? Math.round(ratio * (count - 1)) / (count - 1) : ratio);
      const exit = clamp(page.scrollTop / Math.max(1, el.offsetTop));
      page.style.setProperty('--hero-exit', reduced ? 0 : exit);
      page.style.setProperty('--approach', reduced ? 0 : clamp(-offset / page.clientHeight));
      page.style.setProperty(
        '--story-entry',
        reduced ? 1 : clamp((offset - travel) / (0.47 * page.clientHeight)),
      );
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(page);
    observer.observe(el);
    observer.observe(page.firstElementChild);
    page.addEventListener('scroll', schedule, { passive: true });
    media.addEventListener('change', schedule);
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      page.removeEventListener('scroll', schedule);
      media.removeEventListener('change', schedule);
    };
  }, [root, count]);
  const jump = (i) => {
    const page = root.current,
      el = track.current;
    const start = page.scrollTop + el.getBoundingClientRect().top - page.getBoundingClientRect().top;
    page.scrollTo({ top: start + ((el.offsetHeight - page.clientHeight) * i) / Math.max(1, count - 1) });
  };
  return (
    <section
      className="workflow"
      ref={track}
      style={{ height: 100 + Math.max(0, count - 1) * v.travel * 100 + 'cqh' }}
    >
      <div className="wf-sticky">
        <div className="wf-head">
          <small>01 / {label}</small>
          <small>
            {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </small>
        </div>
        <div className="wf-main">
          <div className="wf-info">
            <div className="wf-steps" role="group" aria-label="Workflow steps">
              {steps.map((step, i) => (
                <button
                  key={i}
                  aria-label={step}
                  aria-current={i === active ? 'step' : undefined}
                  onClick={() => jump(i)}
                >
                  {String(i + 1).padStart(2, '0')}
                </button>
              ))}
            </div>
            <div key={active} className="wf-copy" aria-live="polite" aria-atomic="true">
              <h2>{steps[active]}</h2>
              <p>{notes[active] || v.body}</p>
            </div>
          </div>
          <div className="wf-window">
            <div className="wf-toolbar">
              <b />
              <small>{diagram}</small>
            </div>
            <WorkflowGraphic kind={kind} phase={2 * progress} label={diagram + ' — ' + steps[active]} />
          </div>
        </div>
        <div className="wf-track">
          <div style={{ transform: 'scaleX(' + progress + ')' }} />
        </div>
        <button
          className="wf-next"
          onClick={() =>
            active < count - 1
              ? jump(active + 1)
              : track.current.nextElementSibling.scrollIntoView({ block: 'start' })
          }
        >
          {active < count - 1 ? 'Next step' : 'Continue'} ↓
        </button>
      </div>
    </section>
  );
}
