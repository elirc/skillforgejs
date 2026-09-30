"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ExerciseWorkspaceProps } from "./exercise-workspace-editor";

export type { ExerciseRun } from "./exercise-workspace-editor";

const EditorWorkspace = dynamic(
  () => import("./exercise-workspace-editor").then(module => module.ExerciseWorkspace),
  { ssr: false, loading: () => <p className="p-4 text-sm text-slate-500" role="status">Loading code editor…</p> },
);

/** Keep the editor bundle and its DOM work off the reading path. */
export function ExerciseWorkspace(props: ExerciseWorkspaceProps) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(timer);
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} data-testid="exercise-workspace" className="min-h-64 min-w-0 max-w-full">
      {visible ? <EditorWorkspace {...props} /> : (
        <button type="button" onClick={() => setVisible(true)} className="w-full rounded-lg border border-slate-300 bg-slate-50 p-6 text-left text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          Open code editor
        </button>
      )}
    </div>
  );
}
