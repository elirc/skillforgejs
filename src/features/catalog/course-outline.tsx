"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, CirclePlay, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OUTLINE_PAGE_SIZE, formatDuration } from "./catalog-model";
import { useCatalogNavigation } from "./use-catalog-navigation";

export interface OutlineModule {
  id: string; title: string; total: number;
  lessons: { id: string; title: string; estimatedMinutes: number; completed: boolean; checks: number }[];
}

export function CourseOutline({ slug, modules, nextLessonId, modulesCount, minutes, matched, page, pages }: {
  slug: string; modules: OutlineModule[]; nextLessonId?: string;
  modulesCount: number; minutes: number; matched: number; page: number; pages: number;
}) {
  const { params, query, search, update, clear, pending } = useCatalogNavigation();
  const unfinished = params.get("unfinished") === "1";
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return <section className="mt-8 space-y-4" aria-label="Course lessons" aria-busy={pending}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-semibold">Lessons</h2>
      <span className="text-sm text-slate-500">{modulesCount} modules · {formatDuration(minutes)}</span>
    </div>
    <div className="flex flex-col gap-3 sm:flex-row">
      <label className="relative flex-1"><Search aria-hidden className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" /><Input aria-label="Search lessons" className="pl-9" placeholder="Find a lesson in this course…" value={query} onChange={event => { search(event.target.value); setExpanded({}); }} /></label>
      <Button variant={unfinished ? "default" : "outline"} aria-pressed={unfinished} onClick={() => update("unfinished", unfinished ? "" : "1")}>Unfinished only</Button>
      <Button variant="ghost" onClick={() => setExpanded(Object.fromEntries(modules.map(module => [module.id, true])))}>Expand all</Button>
      <Button variant="ghost" onClick={() => setExpanded(Object.fromEntries(modules.map(module => [module.id, false])))}>Collapse all</Button>
    </div>
    <p role="status" aria-live="polite" className="text-sm text-slate-500">{pending ? "Updating lessons…" : `${matched.toLocaleString()} matching lessons${pages > 1 ? ` · Page ${page} of ${pages}` : ""}`}</p>
    {matched === 0 ? <div className="rounded-lg border border-dashed p-8 text-center"><p>No lessons match these filters.</p><Button className="mt-3" variant="secondary" onClick={clear}>Clear lesson filters</Button></div> : null}
    {modules.map((module, index) => {
      const isOpen = expanded[module.id] ?? (Boolean(query.trim()) || module.lessons.some(lesson => lesson.id === nextLessonId) || index === 0);
      return <details key={module.id} open={isOpen} className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <summary onClick={event => { event.preventDefault(); setExpanded(current => ({ ...current, [module.id]: !isOpen })); }} className="cursor-pointer p-5 font-semibold">
          {module.title}<span className="ml-3 whitespace-nowrap text-xs font-normal text-slate-500">{module.total} lessons{module.lessons.length < module.total ? ` · ${module.lessons.length} shown` : ""}</span>
        </summary>
        {isOpen ? <div className="space-y-2 px-3 pb-3 sm:px-5 sm:pb-5">
          {module.lessons.map(lesson => <Link key={lesson.id} prefetch={false} href={`/courses/${slug}/lessons/${lesson.id}`} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-800 dark:hover:bg-emerald-950">
            {lesson.completed ? <CheckCircle2 aria-label="Completed" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : <CirclePlay aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />}
            <div className="min-w-0 flex-1"><p className="text-sm font-medium">{lesson.title}</p><p className="mt-1 text-xs text-slate-500">{lesson.estimatedMinutes} min · {lesson.checks} checks{lesson.completed ? " · Complete" : lesson.id === nextLessonId ? " · Up next" : ""}</p></div>
          </Link>)}
        </div> : null}
      </details>;
    })}
    {pages > 1 ? <nav aria-label="Lesson pages" className="flex items-center justify-between gap-3">
      <Button variant="outline" disabled={page === 1 || pending} onClick={() => { setExpanded({}); update("page", String(page - 1)); }}>Previous</Button>
      <span className="text-sm tabular-nums">{(page - 1) * OUTLINE_PAGE_SIZE + 1}–{Math.min(page * OUTLINE_PAGE_SIZE, matched)} of {matched}</span>
      <Button variant="outline" disabled={page === pages || pending} onClick={() => { setExpanded({}); update("page", String(page + 1)); }}>Next</Button>
    </nav> : null}
  </section>;
}
