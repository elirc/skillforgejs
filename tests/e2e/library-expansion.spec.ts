import { test, expect, type Route } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

const NAV_TIMEOUT = 180_000;
test.use({ navigationTimeout: NAV_TIMEOUT });

test("library searches lesson titles, persists filters, and opens workshop lessons", async ({ page }) => {
  await page.goto("/tracks");
  await expect(page.getByRole("region", { name: "Library overview" })).toContainText("lessons", { timeout: NAV_TIMEOUT });
  expect(await page.getByRole("link", { name: "Explore course", exact: true }).count()).toBeLessThanOrEqual(12);
  await page.getByRole("link", { name: "Practice workshops", exact: true }).click();
  await expect(page).toHaveURL(/collection=workshops/);
  await page.getByRole("textbox", { name: "Search courses" }).fill("Repair and Protect");
  await expect(page.getByText("Matching lessons").first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Search courses" })).toHaveValue("Repair and Protect");
  await page.getByRole("link", { name: /Repair and Protect/ }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Repair and Protect", { timeout: NAV_TIMEOUT });
  await page.getByRole("link", { name: "Jump to practice" }).click();
  await expect(page).toHaveURL(/#lesson-checks$/);
  await expect(page.getByRole("heading", { name: "Checks", exact: true })).toBeVisible();
});

test("course outline and library remain usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tracks?collection=workshops");
  await page.screenshot({ path: "test-results/library-mobile.png", fullPage: true, caret: "initial" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Explore course" }).first().click();
  const search = page.getByRole("textbox", { name: "Search lessons" });
  await expect(search).toBeVisible({ timeout: NAV_TIMEOUT });
  await search.fill("not-a-real-workshop");
  await expect(page.getByText("No lessons match these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear lesson filters" }).click();
  await search.fill("Repair and Protect");
  await expect(page.getByRole("link", { name: /Repair and Protect/ }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/workshop-outline-mobile.png", fullPage: true, caret: "initial" });
});

test("catalog and outline pagination use shareable server filters", async ({ page }) => {
  await page.goto("/tracks?page=2");
  await expect(page.getByRole("navigation", { name: "Course pages" })).toContainText("13", { timeout: NAV_TIMEOUT });
  const firstTitle = await page.getByRole("link", { name: "Explore course", exact: true }).first().getAttribute("href");
  await page.reload();
  await expect(page.getByRole("link", { name: "Explore course", exact: true }).first()).toHaveAttribute("href", firstTitle!);
  await page.goto("/courses/javascript-easy-workshops?page=2");
  await expect(page.getByRole("navigation", { name: "Lesson pages" })).toContainText("61–120", { timeout: NAV_TIMEOUT });
  await page.getByRole("textbox", { name: "Search lessons" }).fill("Repair and Protect");
  await expect(page).toHaveURL(/q=Repair/);
  await expect(page).not.toHaveURL(/page=2/);
  await expect(page.getByRole("link", { name: /Repair and Protect/ }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Search lessons" })).toHaveValue("Repair and Protect");
});

test("rapid filter changes and debounced search retain every pending selection", async ({ page }) => {
  await page.goto("/tracks?collection=practice");
  await expect(page.getByRole("region", { name: "Library overview" })).toBeVisible({ timeout: NAV_TIMEOUT });

  // Keep server responses pending so this covers the race even on a fast DB.
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const intercept = async (route: Route) => {
    if (route.request().headers().rsc === "1") await held;
    await route.continue();
  };
  await page.route("**/tracks?*", intercept);
  try {
    const languageRequest = page.waitForRequest(request => new URL(request.url()).searchParams.get("language") === "javascript", { timeout: NAV_TIMEOUT });
    await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("javascript");
    await languageRequest;

    const levelRequest = page.waitForRequest(request => new URL(request.url()).searchParams.get("difficulty") === "BEGINNER", { timeout: NAV_TIMEOUT });
    await page.getByRole("combobox", { name: "Level", exact: true }).selectOption("BEGINNER");
    const level = new URL((await levelRequest).url());
    expect(level.searchParams.get("language")).toBe("javascript");

    const searchRequest = page.waitForRequest(request => new URL(request.url()).searchParams.get("q") === "Tiered Usage Charges", { timeout: NAV_TIMEOUT });
    await page.getByRole("textbox", { name: "Search courses" }).fill("Tiered Usage Charges");
    const search = new URL((await searchRequest).url());
    expect(search.searchParams.get("language")).toBe("javascript");
    expect(search.searchParams.get("difficulty")).toBe("BEGINNER");
    expect(search.searchParams.get("collection")).toBe("practice");
  } finally {
    release();
    // Finish every released handler before Playwright removes interception;
    // unroute() alone can auto-handle a request before route.continue() resumes.
    await page.unrouteAll({ behavior: "wait" });
  }
  await expect(page).toHaveURL(url => url.searchParams.get("language") === "javascript" && url.searchParams.get("difficulty") === "BEGINNER" && url.searchParams.get("q") === "Tiered Usage Charges", { timeout: NAV_TIMEOUT });
  await expect(page.getByRole("combobox", { name: "Language", exact: true })).toHaveValue("javascript");
  await expect(page.getByRole("combobox", { name: "Level", exact: true })).toHaveValue("BEGINNER");
  await expect(page.getByRole("region", { name: "Browse courses" }).getByRole("status")).toContainText("1 course · 100 lessons", { timeout: NAV_TIMEOUT });
});

test("scenario practice stays bounded on mobile and runs an authored JavaScript lab", async ({ page }) => {
  const pack = JSON.parse(await readFile(path.resolve("content/practice-packs/practice-tiered-usage.json"), "utf8")) as {
    slug: string;
    title: string;
    modules: { lessons: { title: string; knowledgeItems: { type: string; prompt: string; payload: { referenceSolution?: string; tests?: { name: string }[] } }[] }[] }[];
  };
  const lesson = pack.modules[0].lessons[0];
  const exercise = lesson.knowledgeItems.find(item => item.type === "CODE");
  if (!exercise?.payload.referenceSolution || !exercise.payload.tests?.length) throw new Error("The first practice lesson must contain an executable reference lab.");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tracks");
  const collection = page.getByRole("link", { name: "Scenario practice", exact: true });
  await expect(collection).toBeVisible({ timeout: NAV_TIMEOUT });
  await collection.click();
  await expect(page).toHaveURL(/collection=practice/, { timeout: NAV_TIMEOUT });
  const browse = page.getByRole("region", { name: "Browse courses" });
  await expect(browse.getByRole("status")).toContainText("80 courses · 8,000 lessons", { timeout: NAV_TIMEOUT });
  const cards = browse.getByRole("link", { name: "Explore course", exact: true });
  await expect(cards).toHaveCount(12);
  expect(await cards.count()).toBeLessThanOrEqual(12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByRole("textbox", { name: "Search courses" }).fill("Tiered Usage Charges");
  await expect(browse.getByRole("status")).toContainText("1 course · 100 lessons", { timeout: NAV_TIMEOUT });
  await page.getByRole("link", { name: pack.title, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: pack.title, exact: true })).toBeVisible({ timeout: NAV_TIMEOUT });
  const lessonPages = page.getByRole("navigation", { name: "Lesson pages" });
  await expect(lessonPages).toContainText("1–60 of 100");
  await lessonPages.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/page=2/, { timeout: NAV_TIMEOUT });
  await expect(lessonPages).toContainText("61–100 of 100", { timeout: NAV_TIMEOUT });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/scenario-practice-outline-mobile.png", fullPage: true, caret: "initial" });

  await lessonPages.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(lessonPages).toContainText("1–60 of 100", { timeout: NAV_TIMEOUT });
  await page.getByRole("link", { name: lesson.title }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: lesson.title, exact: true })).toBeVisible({ timeout: NAV_TIMEOUT });
  const code = page.getByRole("heading", { level: 3, name: exercise.prompt, exact: true }).locator("xpath=../..");
  await code.scrollIntoViewIfNeeded();
  const editor = code.locator(".cm-content");
  await expect(editor).toBeVisible({ timeout: NAV_TIMEOUT });
  await editor.click();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(exercise.payload.referenceSolution);
  await expect(editor).toContainText("function solve(input)");
  await code.getByRole("button", { name: "Run", exact: true }).click();
  const total = exercise.payload.tests.length;
  await expect(code.getByText(new RegExp(`${total}\\s*/\\s*${total} tests passed`))).toBeVisible({ timeout: NAV_TIMEOUT });
  await expect(code.getByText(`Pass: ${exercise.payload.tests[0].name}`, { exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/scenario-practice-lab-mobile.png", fullPage: true, caret: "initial" });
  const widths = await page.evaluate(() => ({
    viewport: innerWidth, document: document.documentElement.scrollWidth,
    overflowing: Array.from(document.querySelectorAll("main *")).filter(element => element.getBoundingClientRect().right > innerWidth + 1).slice(0, 12).map(element => ({ tag: element.tagName, class: String(element.className), right: element.getBoundingClientRect().right })),
  }));
  expect(widths.document, JSON.stringify(widths.overflowing)).toBeLessThanOrEqual(widths.viewport);
});
