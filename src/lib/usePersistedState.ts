"use client";

import { useEffect, useState } from "react";

type StorageType = "session" | "local";

function getStorage(type: StorageType) {
  if (typeof window === "undefined") return null;
  return type === "local" ? window.localStorage : window.sessionStorage;
}

export function usePersistedState<T>(
  key: string,
  initialValue: T,
  storageType: StorageType = "session"
) {
  const [state, setState] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  // 1) Load
  useEffect(() => {
    try {
      const storage = getStorage(storageType);
      if (!storage) return;

      const raw = storage.getItem(key);
      if (raw !== null) setState(JSON.parse(raw) as T);
    } catch {}
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Save
  useEffect(() => {
    if (!hydrated) return;
    try {
      const storage = getStorage(storageType);
      if (!storage) return;

      storage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state, hydrated, storageType]);

  return { state, setState, hydrated };
}
