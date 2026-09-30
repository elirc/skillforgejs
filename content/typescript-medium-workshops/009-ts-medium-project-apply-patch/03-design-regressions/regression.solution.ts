type Project = { id: string; title: string; active: boolean };

export function projectApplyPatch(item: Project, patch: Partial<Project>): Project {
  return { ...item, ...patch };
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "id": "1",
        "title": "Old",
        "active": true
      },
      {
        "title": "New"
      }
    ],
    "expected": {
      "id": "1",
      "title": "New",
      "active": true
    }
  }
];
}
