"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, Search, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { CATALOG_PAGE_SIZE, formatDuration, type CatalogCourse, type CatalogData } from "./catalog-model";
import { useCatalogNavigation } from "./use-catalog-navigation";

const labels: Record<string, string> = {
  javascript: "JavaScript", typescript: "TypeScript", csharp: "C#", sql: "SQL", react: "React", python: "Python", web: "Web & HTTP",
  BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced",
  "not-started": "Not started", "in-progress": "In progress", completed: "Completed",
  recommended: "Curriculum order", shortest: "Shortest first", title: "Title A–Z",
};
export function CatalogClient({ data }: { data: CatalogData }) {
  const { params, query, search, update, clear, pending } = useCatalogNavigation();
  const { courses, started, startedCount, languages, tags, overview, results } = data;
  const { page, pages } = results;
  const language = params.get("language") ?? "all";
  const difficulty = params.get("difficulty") ?? "all";
  const tag = params.get("tag") ?? "all";
  const status = params.get("status") ?? "all";
  const sort = params.get("sort") ?? "recommended";
  const collection = params.get("collection") ?? "all";
  const hasFilters = Boolean(query || [language, difficulty, tag, status, collection].some(value => value !== "all"));

  return (
    <div className="space-y-8" aria-busy={pending}>
      <section aria-label="Library overview" className="overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40">
        <div className="grid gap-6 p-6 md:grid-cols-[1.5fr_1fr] md:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Your learning library</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Understand it. Build it. Debug it.</h2>
            <p className="mt-3 max-w-xl leading-7 text-slate-600 dark:text-slate-300">Strengthen your fundamentals, reason through system design, and put each idea into practice with worked examples, code labs, and review questions.</p>
            <nav aria-label="Course collections" className="mt-5 flex flex-wrap gap-2">
              {[["all", "All courses"], ["fundamentals", "Fundamentals"], ["system-design", "System design"], ["foundations", "Core curriculum"], ["workshops", "Practice workshops"], ["practice", "Scenario practice"]].map(([value, label]) => {
                const destination = new URLSearchParams(params.toString());
                if (value === "all") destination.delete("collection"); else destination.set("collection", value);
                if (query.trim()) destination.set("q", query); else destination.delete("q");
                destination.delete("page");
                return <a key={value} href={`/tracks${destination.size ? `?${destination}` : ""}`}
                  className={buttonVariants({ size: "sm", variant: collection === value ? "default" : "outline" })}
                  aria-current={collection === value ? "page" : undefined}
                  onClick={event => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    update("collection", value);
                  }}>{label}</a>;
              })}
            </nav>
            {collection === "fundamentals" || collection === "system-design" ? (
              <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {collection === "fundamentals"
                  ? "Start with values and functions, then connect data, APIs, concurrency, and security. Predict each worked example before running a lab; revisit the checks from your review queue."
                  : "Start with requirements and capacity, then explore data, failure, and complete designs. State your assumptions, compare tradeoffs, and test a small model before adding infrastructure."}
              </p>
            ) : null}
          </div>
          <dl className="grid grid-cols-2 gap-3 self-center">
            {[[overview.courses, "courses"], [overview.lessons, "lessons"], [languages.length, "topic languages"], [overview.completed, "lessons completed"]].map(([value, label]) => (
              <div key={label} className="rounded-xl border border-emerald-200/60 bg-white/70 p-4 dark:border-emerald-900 dark:bg-slate-950/40">
                <dt className="text-xs text-slate-600 dark:text-slate-400">{label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{typeof value === "number" ? value.toLocaleString() : value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {started.length > 0 && !hasFilters ? (
        <section className="space-y-3" aria-label="Continue learning">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Pick up where you left off</h2>
            {startedCount > 3 ? <Button variant="ghost" onClick={() => update("status", "in-progress")}>View all {startedCount}</Button> : null}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {started.map(course => {
              const progress = course;
              return <Link key={course.id} href={`/courses/${course.slug}/lessons/${progress.next!.id}`} className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{labels[course.language] ?? course.language} · {progress.done}/{progress.total} complete</p>
                <h3 className="mt-2 font-semibold">{course.title}</h3>
                <p className="mt-2 text-sm text-slate-500">Next: {progress.next!.title}</p>
                <Progress className="mt-4" value={progress.done / progress.total * 100} />
              </Link>;
            })}
          </div>
        </section>
      ) : null}

      <section className="space-y-4" aria-label="Browse courses">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Explore the library</h2>
          {hasFilters ? <Button variant="ghost" size="sm" onClick={clear}>Clear filters</Button> : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="relative sm:col-span-2 xl:col-span-3">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input className="pl-9" aria-label="Search courses" placeholder="Search courses, lessons, or concepts…" value={query} onChange={event => search(event.target.value)} />
          </label>
          <Select label="Language" value={language} onChange={value => update("language", value)} options={["all", ...languages]} />
          <Select label="Topic" value={tag} onChange={value => update("tag", value)} options={["all", ...tags]} />
          <Select label="Level" value={difficulty} onChange={value => update("difficulty", value)} options={["all", "BEGINNER", "INTERMEDIATE", "ADVANCED"]} />
          <Select label="Progress" value={status} onChange={value => update("status", value)} options={["all", "not-started", "in-progress", "completed"]} />
          <Select label="Sort" value={sort} onChange={value => update("sort", value)} options={["recommended", "shortest", "title"]} />
        </div>
        <p role="status" aria-live="polite" className="text-sm text-slate-500">{pending ? "Updating results…" : `${results.courses} ${results.courses === 1 ? "course" : "courses"} · ${results.lessons.toLocaleString()} lessons${pages > 1 ? ` · Page ${page} of ${pages}` : ""}`}</p>
        {results.courses === 0 ? <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <BookOpen aria-hidden className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 font-semibold">No courses match your filters</h3>
          <p className="mt-2 text-sm text-slate-500">Try a broader concept or another language.</p>
          <Button className="mt-4" variant="secondary" onClick={clear}>Reset library filters</Button>
        </div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{courses.map(course => <CourseCard key={course.id} course={course} />)}</div>}
        {pages > 1 ? <nav aria-label="Course pages" className="flex items-center justify-between gap-3">
          <Button variant="outline" disabled={page === 1 || pending} onClick={() => update("page", String(page - 1))}>Previous</Button>
          <span className="text-sm tabular-nums">{(page - 1) * CATALOG_PAGE_SIZE + 1}–{Math.min(page * CATALOG_PAGE_SIZE, results.courses)} of {results.courses}</span>
          <Button variant="outline" disabled={page === pages || pending} onClick={() => update("page", String(page + 1))}>Next</Button>
        </nav> : null}
      </section>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="space-y-1 text-xs font-medium text-slate-500">{label}
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)} className="block h-10 w-full min-w-0 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {options.map(option => <option key={option} value={option}>{option === "all" ? `Any ${label.toLowerCase()}` : labels[option] ?? option.replaceAll("-", " ")}</option>)}
    </select>
  </label>;
}

function CourseCard({ course }: { course: CatalogCourse }) {
  const stats = course;
  const matches = course.matches;
  const workshop = course.topicTags.includes("workshops");
  return <Card className="flex h-full flex-col overflow-hidden transition hover:border-emerald-300 hover:shadow-md">
    <CardHeader>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2"><Badge>{labels[course.language] ?? course.language}</Badge><Badge>{labels[course.difficulty]}</Badge></div>
        {workshop ? <Wrench aria-label="Workshop" className="h-4 w-4 shrink-0 text-emerald-600" /> : <BookOpen aria-hidden className="h-4 w-4 shrink-0 text-slate-400" />}
      </div>
      <CardTitle><Link className="hover:text-emerald-700 dark:hover:text-emerald-400" href={`/courses/${course.slug}`}>{course.title}</Link></CardTitle>
      <CardDescription className="line-clamp-3">{course.description}</CardDescription>
    </CardHeader>
    <CardContent className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500"><span>{stats.total} lessons</span><span className="inline-flex items-center gap-1"><Clock3 aria-hidden className="h-3.5 w-3.5" />{formatDuration(stats.minutes)}</span></div>
      {matches.length ? <div className="space-y-2 border-l-2 border-emerald-300 pl-3"><p className="text-xs text-slate-500">Matching lessons</p>{matches.map(lesson => <Link key={lesson.id} prefetch={false} className="block text-sm text-emerald-700 hover:underline dark:text-emerald-400" href={`/courses/${course.slug}/lessons/${lesson.id}`}>{lesson.title}</Link>)}</div> : <p className="text-sm text-slate-600 dark:text-slate-400">{course.outcomes[0]}</p>}
      <div className="mt-auto space-y-3 pt-2">
        <div className="flex justify-between text-xs text-slate-500"><span>{labels[stats.status]}</span><span>{stats.done}/{stats.total}</span></div>
        <Progress value={stats.total ? stats.done / stats.total * 100 : 0} />
        <Link className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-400" href={`/courses/${course.slug}`}>Explore course <ArrowRight aria-hidden className="h-4 w-4" /></Link>
      </div>
    </CardContent>
  </Card>;
}
