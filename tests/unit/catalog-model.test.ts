import { describe, expect, it } from "vitest";
import { filterCourses, formatDuration, pageNumber, progressStatus, readCatalogFilters, type CatalogCourse } from "../../src/features/catalog/catalog-model";

const core: CatalogCourse = {
  id: "core", slug: "core", title: "Foundations", description: "Learn the basics", language: "javascript",
  difficulty: "BEGINNER", topicTags: ["arrays"], outcomes: ["Transform collections"],
  total: 2, done: 1, minutes: 20, status: "in-progress", matches: [],
};
const workshop: CatalogCourse = {
  ...core, id: "workshop", slug: "workshop", title: "Repair workshop", language: "typescript", topicTags: ["workshops", "regression"],
  total: 1, done: 1, minutes: 15, status: "completed",
};
const practice: CatalogCourse = {
  ...core, id: "practice", slug: "practice-array-basics", title: "Array scenarios", topicTags: ["arrays"],
  total: 100, done: 0, minutes: 600, status: "not-started",
};

describe("paginated learning library", () => {
  it("searches metadata and database lesson matches without transferring lesson arrays", () => {
    expect(filterCourses([core, workshop], { query: "  EMPTY AGGREGATES  " }, new Set(["core"]))).toEqual([core]);
    expect(filterCourses([core], { query: "  TRANSFORM COLLECTIONS " })).toEqual([core]);
    expect(filterCourses([core, workshop], { query: "missing" })).toEqual([]);
  });
  it("combines progress, language and collection filters", () => {
    expect(filterCourses([core, workshop, practice], { status: "in-progress", language: "javascript", collection: "foundations" })).toEqual([core]);
    expect(filterCourses([core, workshop, practice], { status: "completed", collection: "workshops" })).toEqual([workshop]);
    expect(filterCourses([core, workshop, practice], { status: "not-started" })).toEqual([practice]);
  });
  it("separates scenario practice from the core curriculum and workshops", () => {
    expect(filterCourses([core, workshop, practice], { collection: "practice", tag: "arrays" })).toEqual([practice]);
    expect(filterCourses([core, workshop, practice], { collection: "foundations" })).toEqual([core]);
    expect(filterCourses([core, workshop, practice], { collection: "practice", language: "typescript" })).toEqual([]);
  });
  it("finds fundamentals and system design while preserving the existing collections", () => {
    const fundamentals = { ...core, id: "fundamentals", slug: "foundations-state", topicTags: ["fundamentals-deep-dive", "state"] };
    const systems = { ...core, id: "systems", slug: "systems-data", difficulty: "INTERMEDIATE", topicTags: ["system-design", "state"] };
    const catalog = [core, workshop, practice, fundamentals, systems];
    expect(filterCourses(catalog, { collection: "fundamentals", tag: "state" })).toEqual([fundamentals]);
    expect(filterCourses(catalog, { collection: "system-design", difficulty: "INTERMEDIATE" })).toEqual([systems]);
    expect(filterCourses(catalog, { collection: "foundations" })).toEqual([core]);
    expect(filterCourses(catalog, { collection: "practice" })).toEqual([practice]);
    expect(filterCourses(catalog, { collection: "system-design", difficulty: "BEGINNER" })).toEqual([]);
  });
  it("handles aggregate progress including an empty course", () => {
    expect(progressStatus(0, 0)).toBe("not-started");
    expect(progressStatus(0, 100)).toBe("not-started");
    expect(progressStatus(1, 100)).toBe("in-progress");
    expect(progressStatus(100, 100)).toBe("completed");
  });
  it("sorts aggregate duration without changing curriculum order", () => {
    const courses = [core, workshop, practice];
    expect(filterCourses(courses, { sort: "shortest" })).toEqual([workshop, core, practice]);
    expect(courses).toEqual([core, workshop, practice]);
  });
  it("clamps malformed page URLs to whole, valid pages", () => {
    for (const value of [null, undefined, "NaN", "Infinity", "-4", "0"]) expect(pageNumber(value, 3)).toBe(1);
    expect(pageNumber("2.9", 3)).toBe(2);
    expect(pageNumber("99", 3)).toBe(3);
    expect(pageNumber("2", 0)).toBe(1);
  });
  it("ignores ambiguous repeated URL parameters", () => {
    expect(readCatalogFilters({ q: ["x", "y"], page: "2", collection: "practice" })).toMatchObject({ query: undefined, page: "2", collection: "practice" });
  });
  it("formats short and long course estimates", () => {
    expect(formatDuration(25)).toBe("25 min");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(135)).toBe("2h 15m");
  });
});
