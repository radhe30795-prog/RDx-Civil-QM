import { useEffect, useState } from "react";

/**
 * App-level specification section: PMGSY (MoRD Rural Roads) or
 * MoRTH (highway specifications). Chosen on the dashboard after
 * login, switchable from the header, remembered on the device.
 * The section decides which gradation presets the sieve test
 * opens with and is stamped on every saved test entry.
 */
export type SpecMode = "PMGSY" | "MoRTH";

const KEY = "rdx-qm-spec-mode";
const EVENT = "rdx-qm-spec-mode-change";

export function getSpecMode(): SpecMode {
  try {
    return localStorage.getItem(KEY) === "MoRTH" ? "MoRTH" : "PMGSY";
  } catch {
    return "PMGSY";
  }
}

export function setSpecMode(mode: SpecMode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* storage unavailable — mode still applies for this session */
  }
  window.dispatchEvent(new CustomEvent<SpecMode>(EVENT, { detail: mode }));
}

export function useSpecMode(): [SpecMode, (m: SpecMode) => void] {
  const [mode, setMode] = useState<SpecMode>(getSpecMode);
  useEffect(() => {
    const onChange = (e: Event) => setMode((e as CustomEvent<SpecMode>).detail);
    const onStorage = () => setMode(getSpecMode());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return [mode, setSpecMode];
}
