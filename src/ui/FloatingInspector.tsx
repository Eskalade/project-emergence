import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

// An interactive, non-modal popover: focus can stay on the inspected action.
export function FloatingInspector({
  anchor,
  pinned,
  label,
  onDismiss,
  children,
}: {
  anchor: HTMLElement | null;
  pinned: boolean;
  label: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const dismissRef = useRef(onDismiss);
  useLayoutEffect(() => {
    dismissRef.current = onDismiss;
  });
  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const group = anchor?.closest<HTMLElement>('.structure');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => clearTimeout(timer);
    const restore = () => {
      if (panel.contains(document.activeElement))
        anchor?.focus({ preventScroll: true });
    };
    const close = () => {
      cancel();
      dismissRef.current();
    };
    const position = () => {
      const box = anchor?.isConnected ? anchor.getBoundingClientRect() : null;
      const width = panel.offsetWidth,
        height = panel.offsetHeight;
      const margin = 8,
        gap = 8;
      let left = (innerWidth - width) / 2,
        top = (innerHeight - height) / 2;
      if (box) {
        if (box.right + gap + width <= innerWidth - margin) {
          left = box.right + gap;
          top = box.top;
        } else if (box.left - gap - width >= margin) {
          left = box.left - gap - width;
          top = box.top;
        } else {
          left = box.left;
          top =
            innerHeight - box.bottom >= height + gap
              ? box.bottom + gap
              : box.top - gap - height;
        }
      }
      panel.style.left = `${Math.max(margin, Math.min(left, innerWidth - width - margin))}px`;
      panel.style.top = `${Math.max(margin, Math.min(top, innerHeight - height - margin))}px`;
      panel.style.visibility = 'visible';
    };
    const leave = (event: MouseEvent) => {
      const target = event.relatedTarget;
      if (
        target instanceof Node &&
        (panel.contains(target) || group?.contains(target))
      )
        return;
      if (!pinned)
        timer = setTimeout(() => {
          if (
            !panel.contains(document.activeElement) &&
            !group?.contains(document.activeElement)
          )
            close();
        }, 160);
    };
    const outside = (event: PointerEvent) => {
      if (
        !pinned &&
        event.target instanceof Node &&
        !panel.contains(event.target) &&
        !group?.contains(event.target)
      )
        close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        restore();
        close();
      }
    };
    const closeClick = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('[data-close-inspector]')
      )
        restore();
    };
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    if (anchor) observer.observe(anchor);
    const previousDescription = anchor?.getAttribute('aria-describedby');
    anchor?.setAttribute('aria-describedby', 'nearby-details');
    panel.addEventListener('toggle', position, true);
    position();
    if (pinned) panel.focus({ preventScroll: true });
    group?.addEventListener('mouseleave', leave);
    group?.addEventListener('mouseenter', cancel);
    panel.addEventListener('mouseleave', leave);
    panel.addEventListener('mouseenter', cancel);
    panel.addEventListener('click', closeClick, true);
    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape, true);
    return () => {
      cancel();
      observer.disconnect();
      panel.removeEventListener('toggle', position, true);
      if (anchor) {
        if (previousDescription)
          anchor.setAttribute('aria-describedby', previousDescription);
        else anchor.removeAttribute('aria-describedby');
      }
      group?.removeEventListener('mouseleave', leave);
      group?.removeEventListener('mouseenter', cancel);
      panel.removeEventListener('mouseleave', leave);
      panel.removeEventListener('mouseenter', cancel);
      panel.removeEventListener('click', closeClick, true);
      window.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', escape, true);
    };
  }, [anchor, pinned]);
  return createPortal(
    <section
      ref={ref}
      tabIndex={-1}
      id="nearby-details"
      data-anchor-id={anchor?.dataset.structureId}
      className={`structure-inspector compact-inspector floating-inspector${pinned ? ' is-pinned' : ''}`}
      aria-label={label}
      style={{ visibility: 'hidden' }}
    >
      {children}
    </section>,
    document.body,
  );
}
