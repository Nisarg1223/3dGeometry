import { useEffect, useId, useRef, useState } from 'react';
import './responsiveNav.css';

export default function ResponsiveNav({ children, site = false, mini = false, variant = '' }) {
  const id = useId();
  const button = useRef(null);
  const panel = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const trigger = button.current;
    const menu = panel.current;
    const outside = (event) => {
      if (!trigger.contains(event.target) && !menu.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.focus({ preventScroll: true });
      }
    };
    const surface = trigger.closest('[data-template-scroll]');
    const measure = () => {
      if (!trigger.offsetWidth) return setOpen(false);
      const bottom = surface?.getBoundingClientRect().bottom ?? window.innerHeight;
      menu.style.maxHeight = Math.max(0, bottom - menu.getBoundingClientRect().top - 10) + 'px';
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(trigger);
    if (surface) observer.observe(surface);
    const dismiss = () => setOpen(false);
    surface?.addEventListener('scroll', dismiss);
    window.addEventListener('resize', measure);
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      observer.disconnect();
      surface?.removeEventListener('scroll', dismiss);
      window.removeEventListener('resize', measure);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      menu.style.removeProperty('max-height');
    };
  }, [open]);

  if (mini) return <nav className={variant}>{children}</nav>;
  const label = site ? 'Site menu' : 'Template menu';
  return (
    <>
      <button
        type="button"
        ref={button}
        className="nav-toggle"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d={open ? 'M5 5L19 19M19 5L5 19' : 'M3 5H21M3 12H21M3 19H21'} />
        </svg>
      </button>
      <nav
        id={id}
        aria-label={label}
        ref={panel}
        className={`nav-links ${variant}`}
        data-lenis-prevent={open ? '' : undefined}
        onClick={(event) => {
          if (open && event.target.closest('button,a')) {
            setOpen(false);
            button.current.focus({ preventScroll: true });
          }
        }}
      >
        {children}
      </nav>
    </>
  );
}
