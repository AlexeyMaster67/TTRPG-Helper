import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

interface MapToolPopoverProps {
  anchorRef: RefObject<HTMLDivElement>;
  children: ReactNode;
  className?: string;
}

export function MapToolPopover({ anchorRef, children, className }: MapToolPopoverProps) {
  const [bounds, setBounds] = useState({ left: 8, bottom: 64, width: 350, maxHeight: 400 });
  useLayoutEffect(() => {
    const update = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const boundary = anchor.closest('[data-map-viewport]')?.getBoundingClientRect();
      const leftEdge = Math.max(8, (boundary?.left ?? 0) + 8);
      const rightEdge = Math.min(window.innerWidth - 8, (boundary?.right ?? window.innerWidth) - 8);
      const width = Math.min(350, Math.max(0, rightEdge - leftEdge));
      const topEdge = Math.max(8, (boundary?.top ?? 0) + 8);
      setBounds({
        left: Math.max(leftEdge, Math.min(rect.left, rightEdge - width)),
        bottom: window.innerHeight - rect.top + 8,
        width,
        maxHeight: Math.max(0, rect.top - topEdge - 8),
      });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [anchorRef]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      data-map-tool-popover
      className={clsx(
        'bg-elevated border border-border-strong rounded-md shadow-panel p-3 text-xs font-sans text-primary',
        className
      )}
      style={{ position: 'fixed', zIndex: 100, ...bounds, overflowY: 'auto' }}
    >
      {children}
    </div>,
    document.body
  );
}
