type Team = { id: string; label: string; active: boolean };

export function teamApplyPatch(item: Team, patch: Partial<Team>): Team {
  return { ...item, ...patch };
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "id": "1",
        "label": "Old",
        "active": true
      },
      {
        "label": "New"
      }
    ],
    "expected": {
      "id": "1",
      "label": "New",
      "active": true
    }
  }
];
}
