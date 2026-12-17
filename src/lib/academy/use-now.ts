'use client';

import { useEffect, useState } from 'react';

/** Heure courante stable pendant un rendu (mise à jour chaque minute) : évite d'appeler Date.now() pendant le rendu. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
