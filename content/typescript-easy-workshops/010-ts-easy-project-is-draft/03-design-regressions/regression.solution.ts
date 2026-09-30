type Status = "draft" | "published" | "archived";

export function projectIsDraft(status: Status): boolean {
  return status === "draft";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "draft"
    ],
    "expected": true
  }
];
}
