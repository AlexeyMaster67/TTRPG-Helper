import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { createPortal } from 'react-dom';

export function MapToolbarTooltipSurface({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const id = useId();
  const anchorRef = useRef<HTMLElement | null>(null);
  const [tooltip, setTooltip] = useState({ text: '', x: 0, y: 0, visible: false });

  const hide = () => {
    const anchor = anchorRef.current;
    if (anchor) {
      const descriptions = (anchor.getAttribute('aria-describedby') || '')
        .split(' ')
        .filter((value) => value && value !== id);
      if (descriptions.length) anchor.setAttribute('aria-describedby', descriptions.join(' '));
      else anchor.removeAttribute('aria-describedby');
    }
    anchorRef.current = null;
    setTooltip((previous) => ({ ...previous, visible: false }));
  };

  const show = (target: EventTarget) => {
    const anchor = (target as Element).closest<HTMLElement>('[data-tooltip]');
    if (!anchor || anchor === anchorRef.current) return;
    hide();
    const rect = anchor.getBoundingClientRect();
    anchorRef.current = anchor;
    const descriptions = anchor.getAttribute('aria-describedby');
    anchor.setAttribute('aria-describedby', descriptions ? `${descriptions} ${id}` : id);
    const halfWidth = Math.min(192, (window.innerWidth - 16) / 2);
    const x = Math.max(
      halfWidth + 8,
      Math.min(rect.left + rect.width / 2, window.innerWidth - halfWidth - 8)
    );
    setTooltip({ text: anchor.dataset.tooltip || '', x, y: rect.top, visible: true });
  };

  useEffect(() => {
    const dismiss = () => hide();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    window.addEventListener('keydown', keyboard);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('keydown', keyboard);
      const anchor = anchorRef.current;
      if (anchor) {
        const descriptions = (anchor.getAttribute('aria-describedby') || '')
          .split(' ')
          .filter((value) => value && value !== id);
        if (descriptions.length) anchor.setAttribute('aria-describedby', descriptions.join(' '));
        else anchor.removeAttribute('aria-describedby');
      }
    };
  }, [id]);

  return (
    <div
      {...props}
      onMouseOver={(event) => show(event.target)}
      onMouseOut={(event) => {
        if (!anchorRef.current?.contains(event.relatedTarget as Node | null)) hide();
      }}
      onFocus={(event) => show(event.target)}
      onBlur={hide}
      onPointerDown={hide}
    >
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            aria-hidden={!tooltip.visible}
            className={`pointer-events-none fixed z-[var(--z-overlay,80)] -translate-x-1/2 -translate-y-full transition-opacity duration-150 motion-reduce:transition-none ${
              tooltip.visible ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ left: tooltip.x, top: tooltip.y }}
          >
            <div className="mb-2 max-w-[min(24rem,calc(100vw-1rem))] rounded-sm border border-border-strong bg-elevated px-2.5 py-1.5 text-center text-[11px] font-sans font-medium text-primary shadow-panel">
              {tooltip.text}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
