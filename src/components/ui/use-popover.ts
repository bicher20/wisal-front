'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';

/**
 * Menu déroulant accessible (bouton + panneau) : fermeture au clic extérieur et à Échap (le focus revient au bouton),
 * comme les menus de compte de Leboncoin, Airbnb ou GitHub. Le panneau reçoit l'id lié par aria-controls.
 */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return {
    open,
    setOpen,
    close,
    triggerProps: { ref: triggerRef, 'aria-expanded': open, 'aria-controls': open ? id : undefined, onClick: () => setOpen((o) => !o) },
    panelProps: { ref: panelRef, id },
  };
}
