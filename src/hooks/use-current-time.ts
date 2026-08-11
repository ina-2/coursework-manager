"use client";

import { useEffect, useState } from "react";

const CLOCK_REFRESH_MS = 60_000;

export function useCurrentTime(initialNow: string) {
  const [now, setNow] = useState(() => new Date(initialNow));
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), CLOCK_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
