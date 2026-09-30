export const CATALOG_PAGE_SIZE = 12;
export const OUTLINE_PAGE_SIZE = 60;

export interface CatalogFilters {
  query?: string; language?: string; difficulty?: string; tag?: string;
  status?: string; sort?: string; collection?: string; page?: string;
}

export interface CatalogCourse {
  id: string; slug: string; title: string; description: string; language: string;
  topicTags: string[]; difficulty: string; outcomes: string[];
  total: number; done: number; minutes: number;
  status: "not-started" | "in-progress" | "completed";
  next?: { id: string; title: string };
  matches: { id: string; title: string }[];
}

export interface CatalogData {
  courses: CatalogCourse[]; started: CatalogCourse[]; startedCount: number;
  languages: string[]; tags: string[];
  overview: { courses: number; lessons: number; completed: number };
  results: { courses: number; lessons: number; page: number; pages: number };
}

export function progressStatus(done: number, total: number): CatalogCourse["status"] {
  return done === 0 ? "not-started" : done === total ? "completed" : "in-progress";
}

/** Runs on the server over one aggregate per course, never over lesson payloads. */
export function filterCourses(courses: CatalogCourse[], filters: CatalogFilters, lessonMatches = new Set<string>()) {
  const query = (filters.query ?? "").trim().toLowerCase();
  const matches = courses.filter(course => {
    const searchable = [course.title, course.description, ...course.topicTags, ...course.outcomes].join(" ").toLowerCase();
    const collection = course.slug.startsWith("practice-") || course.topicTags.includes("practice-variants") ? "practice"
      : course.topicTags.includes("workshops") ? "workshops"
      : course.topicTags.includes("system-design") ? "system-design"
      : course.topicTags.includes("fundamentals-deep-dive") ? "fundamentals" : "foundations";
    return (!query || searchable.includes(query) || lessonMatches.has(course.id)) &&
      (!filters.language || filters.language === "all" || course.language === filters.language) &&
      (!filters.difficulty || filters.difficulty === "all" || course.difficulty === filters.difficulty) &&
      (!filters.tag || filters.tag === "all" || course.topicTags.includes(filters.tag)) &&
      (!filters.status || filters.status === "all" || course.status === filters.status) &&
      (!filters.collection || filters.collection === "all" || collection === filters.collection);
  });
  if (filters.sort === "title") matches.sort((a, b) => a.title.localeCompare(b.title));
  if (filters.sort === "shortest") matches.sort((a, b) => a.minutes - b.minutes);
  return matches;
}

export function formatDuration(minutes: number) {
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ""}`;
}

export function pageNumber(value: string | null | undefined, pages: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(Math.max(1, pages), Math.max(1, Math.floor(parsed))) : 1;
}

export function readCatalogFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : undefined;
  return { query: value("q"), language: value("language"), difficulty: value("difficulty"), tag: value("tag"), status: value("status"), sort: value("sort"), collection: value("collection"), page: value("page") };
}
