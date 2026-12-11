"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import type { UserProfile } from "@/types/subscription";
import { ALL_QUESTIONS, DEFAULT_PROFILE } from "@/types/subscription";

const KEY = "userProfile";

function read(): UserProfile {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PROFILE;
    const stored = JSON.parse(raw);
    // 예전 온보딩(열 단계)을 끝낸 사람은 모든 조건을 이미 답한 것으로 본다.
    if (!Array.isArray(stored.answered)) stored.answered = ALL_QUESTIONS;
    return { ...DEFAULT_PROFILE, ...stored };
  } catch {
    return DEFAULT_PROFILE;
  }
}

interface ProfileCtx {
  profile: UserProfile;
  /** 화면에서만 바꾼다. save()를 불러야 기기에 저장된다. (내 조건 화면) */
  setProfile: (p: UserProfile) => void;
  save: (extra?: Partial<UserProfile>) => void;
  /** 바꾸는 즉시 기기에 저장한다. (첫 화면의 질문) */
  commit: (partial: Partial<UserProfile>) => void;
  dirty: boolean;
  hasSetup: boolean;
  mounted: boolean;
}

const Ctx = createContext<ProfileCtx>({
  profile: DEFAULT_PROFILE,
  setProfile: () => {},
  save: () => {},
  commit: () => {},
  dirty: false,
  hasSetup: false,
  mounted: false,
});

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setState] = useState<UserProfile>(DEFAULT_PROFILE);
  const [saved, setSaved] = useState("");
  const [hasSetup, setHasSetup] = useState(false);
  const [mounted, setMounted] = useState(false);
  const latest = useRef<UserProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    const loaded = read();
    latest.current = loaded;
    setState(loaded);
    setSaved(JSON.stringify(loaded));
    setHasSetup(!!localStorage.getItem(KEY));
    setMounted(true);
  }, []);

  const setProfile = useCallback((p: UserProfile) => {
    latest.current = p;
    setState(p);
  }, []);

  const persist = useCallback((next: UserProfile) => {
    latest.current = next;
    setState(next);
    const json = JSON.stringify(next);
    localStorage.setItem(KEY, json);
    setSaved(json);
    setHasSetup(true);
  }, []);

  const save = useCallback(
    (extra?: Partial<UserProfile>) => persist({ ...latest.current, ...extra }),
    [persist]
  );
  const commit = useCallback(
    (partial: Partial<UserProfile>) => persist({ ...latest.current, ...partial }),
    [persist]
  );

  const dirty = mounted && JSON.stringify(profile) !== saved;

  return (
    <Ctx.Provider value={{ profile, setProfile, save, commit, dirty, hasSetup, mounted }}>
      {children}
    </Ctx.Provider>
  );
}

export function useProfile() {
  return useContext(Ctx);
}
