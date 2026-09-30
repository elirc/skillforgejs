"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Keep keystrokes local and request only the selected server-rendered page. */
export function useCatalogNavigation() {
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const serverParams = params.toString();
  const intent = useRef(new URLSearchParams(serverParams));
  const observed = useRef(serverParams);
  const requested = useRef(new Set<string>());

  useEffect(() => {
    // An older response can arrive after another selection or an unsubmitted
    // search draft. Only external navigation may replace the current intent.
    if (serverParams !== observed.current && !requested.current.has(serverParams)) {
      intent.current = new URLSearchParams(serverParams);
    }
    observed.current = serverParams;
  }, [serverParams]);

  useEffect(() => {
    const restore = () => {
      clearTimeout(timer.current);
      intent.current = new URLSearchParams(window.location.search);
      requested.current.clear();
      setQuery(intent.current.get("q") ?? "");
    };
    window.addEventListener("popstate", restore);
    return () => { clearTimeout(timer.current); window.removeEventListener("popstate", restore); };
  }, []);

  function navigate(next: URLSearchParams) {
    const target = next.toString();
    intent.current = new URLSearchParams(target);
    requested.current.add(target);
    // Remember recent responses without growing this set for a long session.
    if (requested.current.size > 64) requested.current.delete(requested.current.values().next().value!);
    startTransition(() => router.replace(`${path}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  function update(key: string, value: string) {
    clearTimeout(timer.current);
    const next = new URLSearchParams(intent.current);
    if (key === "q") {
      setQuery(value);
      if (value.trim()) next.set("q", value); else next.delete("q");
    } else {
      if (!value || value === "all" || (key === "sort" && value === "recommended")) next.delete(key);
      else next.set(key, value);
    }
    if (key !== "page") next.delete("page");
    navigate(next);
  }

  function search(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    const next = new URLSearchParams(intent.current);
    if (value.trim()) next.set("q", value); else next.delete("q");
    next.delete("page");
    intent.current = next;
    // Read the latest intent when the timer fires, never the render that
    // captured the keystroke before another filter was changed.
    timer.current = setTimeout(() => navigate(new URLSearchParams(intent.current)), 300);
  }

  function clear() {
    clearTimeout(timer.current);
    setQuery("");
    navigate(new URLSearchParams());
  }

  return { params, query, search, update, clear, pending };
}
