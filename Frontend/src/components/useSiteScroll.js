import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

// The gallery owns the window. Editor panels and previews scroll independently.
export default function useSiteScroll(panel, tab) {
  const instance = useRef(null);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wrapper = panel?.current;
    function reset() {
      instance.current?.destroy();
      instance.current = null;
      if (reduce.matches) return;
      instance.current = new Lenis({
        ...(wrapper && { wrapper, content: wrapper, naiveDimensions: true }),
        autoRaf: true,
        lerp: 0.105,
        allowNestedScroll: true,
        syncTouch: false,
      });
    }
    reset();
    reduce.addEventListener('change', reset);
    return () => {
      reduce.removeEventListener('change', reset);
      instance.current?.destroy();
      instance.current = null;
    };
  }, [panel, tab]);
  return instance;
}
