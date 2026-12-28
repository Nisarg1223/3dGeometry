import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import './templateScroll.css';

// One independent scroll surface per open template. Gallery thumbnails stay inert.
const instances = new WeakMap();
export function scrollView(el, { top, behavior }) {
  if (top == null) return;
  const y =
    typeof top === 'number'
      ? top
      : el.scrollTop + top.getBoundingClientRect().top - el.getBoundingClientRect().top;
  const instance = instances.get(el);
  if (instance) instance.scrollTo(y, { immediate: behavior === 'instant' });
  else el.scrollTo({ top: y, behavior: 'instant' });
}
export function useTemplateScroll(ref, mini = false) {
  const position = useRef(0);
  useEffect(() => {
    if (mini) return;
    const el = ref.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    el.setAttribute('data-template-scroll', '');
    const update = () => {
      const fraction = Math.max(
        0,
        Math.min(1, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)),
      );
      position.current = reduce.matches ? Math.round(fraction) : fraction;
      if (el.hasAttribute('data-stage-scroll'))
        el.style.setProperty('--travel-y', reduce.matches ? 0 : fraction);
    };
    function reset() {
      instances.get(el)?.destroy();
      instances.delete(el);
      if (!reduce.matches) {
        // Re-evaluate the limit for editor changes, image loads and chapter resizes.
        const instance = new Lenis({
          wrapper: el,
          content: el,
          autoRaf: true,
          naiveDimensions: true,
          lerp: 0.105,
          allowNestedScroll: true,
          syncTouch: false,
        });
        instances.set(el, instance);
      }
      update();
    }
    reset();
    el.addEventListener('scroll', update, { passive: true });
    reduce.addEventListener('change', reset);
    return () => {
      reduce.removeEventListener('change', reset);
      el.removeEventListener('scroll', update);
      instances.get(el)?.destroy();
      instances.delete(el);
      el.removeAttribute('data-template-scroll');
    };
  }, [ref, mini]);
  return position;
}
