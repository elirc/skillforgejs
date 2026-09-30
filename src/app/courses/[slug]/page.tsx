import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getCourseBySlug, getCourseMetadata } from "@/features/catalog/queries";
import { CourseOutline } from "@/features/catalog/course-outline";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseMetadata(slug);
  if (!course) return {};
  return {
    title: `${course.title} | Skillforge`,
    description: course.description,
  };
}

export default async function CoursePage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const search = await searchParams;
  const course = await getCourseBySlug(slug, { query: typeof search.q === "string" ? search.q : undefined, unfinished: search.unfinished === "1", page: typeof search.page === "string" ? search.page : undefined });
  if (!course) notFound();

  const { done: completed, total, resume } = course;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <SiteShell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge>{course.language}</Badge>
            <Badge>{course.difficulty.toLowerCase()}</Badge>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight">{course.title}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-8 text-slate-600 dark:text-slate-400">{course.description}</p>
          {course.prerequisites.length ? <p className="mt-3 text-sm">Recommended first: {course.prerequisites.map((prerequisite, index) => <span key={prerequisite}>{index > 0 ? ", " : ""}<Link className="text-emerald-600 underline" href={`/courses/${prerequisite}`}>{prerequisite.replaceAll("-", " ")}</Link></span>)}</p> : <p className="mt-3 text-sm text-slate-500">No course prerequisites.</p>}
          {slug === "web-http-fundamentals" ? <Link className="mt-3 block text-emerald-700 underline dark:text-emerald-300" href="/playground/http">Practice in the HTTP request playground</Link> : null}
          {slug === "csharp-foundations" ? <Link className="mt-3 block text-emerald-700 underline dark:text-emerald-300" href="/projects">Download the console inventory and CSV importer mini-projects</Link> : null}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {course.outcomes.map((outcome) => (
              <div key={outcome} className="rounded-lg border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
                {outcome}
              </div>
            ))}
          </div>
        </section>
        <aside className="h-fit rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-semibold">Course progress</h2>
          {resume ? <Link className="mt-4 block rounded bg-emerald-600 px-4 py-3 text-center font-medium text-white" href={`/courses/${course.slug}/lessons/${resume.id}`}>{completed === total ? "Revisit course" : completed > 0 ? "Resume learning" : "Start course"}</Link> : null}
          <Progress className="mt-4" value={progress} />
          <p className="mt-2 text-sm text-slate-500">
            {completed}/{total} lessons complete
          </p>
        </aside>
      </div>

      <CourseOutline slug={course.slug} nextLessonId={resume?.id} modules={course.modules} modulesCount={course.modulesCount} minutes={course.minutes} matched={course.matched} page={course.page} pages={course.pages} />
    </SiteShell>
  );
}
