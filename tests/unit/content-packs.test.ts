import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { loadPracticePacks } from "../../scripts/lib/content";

describe("precompiled practice packs", () => {
  let directory: string;
  beforeAll(async () => { directory = await mkdtemp(join(tmpdir(), "skillforge-pack-test-")); });
  afterAll(async () => {
    if (dirname(resolve(directory)) !== resolve(tmpdir()) || !basename(directory).startsWith("skillforge-pack-test-")) throw new Error("Unexpected test directory");
    await rm(directory, { recursive: true, force: true });
  });
  it("loads scoped packs without parsing unrelated malformed files", async () => {
    await writeFile(join(directory, "selected.json"), JSON.stringify({
      slug: "selected", title: "Selected", description: "Fixture", language: "javascript",
      topicTags: [], difficulty: "BEGINNER", order: 1, outcomes: [], modules: [],
    }));
    await writeFile(join(directory, "broken.json"), "invalid JSON");
    expect(await loadPracticePacks(["selected"], directory)).toEqual([expect.objectContaining({ slug: "selected", version: "1" })]);
    await expect(loadPracticePacks(undefined, directory)).rejects.toThrow('Practice pack "broken.json" failed validation');
    expect(await loadPracticePacks(["missing"], directory)).toEqual([]);
  });
  it("rejects filenames that would make scoped content selection ambiguous", async () => {
    await writeFile(join(directory, "wrong.json"), JSON.stringify({
      slug: "actual-slug", title: "Mismatch", description: "Fixture", language: "javascript",
      topicTags: [], difficulty: "BEGINNER", order: 1, outcomes: [], modules: [],
    }));
    await expect(loadPracticePacks(["wrong"], directory)).rejects.toThrow("slug must match the pack filename");
  });
});
