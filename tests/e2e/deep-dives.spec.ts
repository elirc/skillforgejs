import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CourseSeed } from "../../src/lib/content-schema";
const visibleText = (text: string) => text.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");

test.beforeAll(async ({ request }) => {
  // Compile the three route types before Chromium starts competing for memory.
  // These are UI behavior checks; development compilation is not a load-time SLA.
  test.setTimeout(900_000);
  const tracks = await request.get("/tracks", { timeout: 360_000 });
  expect(tracks.status()).toBe(200);
  const course = await request.get("/courses/foundations-values-control", { timeout: 360_000 });
  expect(course.status()).toBe(200);
  const firstLesson = (await course.text()).match(/href="(\/courses\/foundations-values-control\/lessons\/[^"?#]+)"/);
  expect(firstLesson, "The installed course must link to a lesson").toBeTruthy();
  const lesson = await request.get(firstLesson![1], { timeout: 360_000 });
  expect(lesson.status(), "The nested lesson route must survive a server restart").toBe(200);
});

for (const [collection, title, totalCourses] of [["fundamentals", "Fundamentals", 8], ["system-design", "System design", 4]] as const) {
  test(`${title} is discoverable on mobile and a new lesson can be completed`, async ({ page }) => {
    const manifest = JSON.parse(await readFile("content/_authoring/deep-dive-manifest.json", "utf8")) as { courses: { slug: string }[] };
    const entry = manifest.courses.find(course => course.slug.startsWith(collection === "fundamentals" ? "foundations-" : "systems-"));
    if (!entry) throw new Error("Missing course in new collection");
    // Content schemas and every fixture are validated before this browser suite.
    // Keep runtime imports from the app out of Playwright's separate module loader.
    const pack = JSON.parse(await readFile(path.join("content/deep-dive-packs", `${entry.slug}.json`), "utf8")) as CourseSeed;
    const lesson = pack.modules.flatMap(section => section.lessons).find(lesson => lesson.knowledgeItems.some(item => item.type === "CODE"));
    if (!lesson) throw new Error("The course must have a code lab");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tracks");
    await page.getByRole("navigation", { name: "Course collections" }).getByRole("link", { name: title, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`collection=${collection}`));
    await expect(page.getByRole("region", { name: "Browse courses" }).getByRole("status")).toContainText(`${totalCourses} courses · ${totalCourses * 10} lessons`);
    await page.getByRole("link", { name: pack.title, exact: true }).click();
    await page.getByRole("button", { name: "Expand all", exact: true }).click();
    await page.getByRole("link", { name: lesson.title }).first().click();
    // A first visit compiles the lesson route on the development test server.
    await expect(page.getByRole("heading", { level: 1, name: lesson.title, exact: true })).toBeVisible({ timeout: 180_000 });
    const referenceLink = page.locator('article a[href^="https://"]').first();
    await expect(referenceLink).toBeVisible();
    await expect(referenceLink).toHaveAttribute("rel", "noopener noreferrer");
    for (const [index, item] of lesson.knowledgeItems.entries()) {
      const check = page.locator(`#check-${index + 1}`);
      if (item.type === "MCQ") {
        await check.getByRole("button", { name: visibleText(item.payload.answer), exact: true }).click();
        await check.getByRole("button", { name: "Check", exact: true }).click();
      } else if (item.type === "CODE") {
        await check.scrollIntoViewIfNeeded();
        const editor = check.locator(".cm-content");
        await expect(editor).toBeVisible();
        await editor.click();
        await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
        await page.keyboard.insertText(item.payload.referenceSolution);
        await check.getByRole("button", { name: "Run", exact: true }).click();
        const count = item.payload.tests.length;
        await expect(check.getByText(new RegExp(`${count}\\s*/\\s*${count} tests passed`))).toBeVisible();
      }
    }
    await page.getByRole("button", { name: "Complete lesson", exact: true }).click();
    await expect(page.getByRole("button", { name: "Completed", exact: true })).toBeDisabled({ timeout: 60_000 });
    await page.reload();
    await expect(page.getByRole("button", { name: "Completed", exact: true })).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/${collection}-lesson-mobile.png`, fullPage: true, caret: "initial" });
  });
}

test("collection links provide native destinations that preserve active filters", async ({ page }) => {
    await page.goto("/tracks?language=javascript&q=state&page=2");
    const link = page.getByRole("navigation", { name: "Course collections" }).getByRole("link", { name: "Fundamentals", exact: true });
    await expect(link).toBeVisible();
    const href = await link.getAttribute("href");
    expect(href).toBeTruthy();
    // Follow the real href directly to verify the fallback for a click that
    // reaches the server before the client navigation handler hydrates.
    await page.goto(href!);
    await expect(page).toHaveURL(url => url.searchParams.get("collection") === "fundamentals" && url.searchParams.get("language") === "javascript" && url.searchParams.get("q") === "state" && !url.searchParams.has("page"));
    await expect(page.getByRole("navigation", { name: "Course collections" }).getByRole("link", { name: "Fundamentals", exact: true })).toHaveAttribute("aria-current", "page");
});
