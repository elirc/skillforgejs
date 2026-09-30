type Account = { id: string; displayName: string; active: boolean };

export function accountApplyPatch(item: Account, patch: Partial<Account>): Account {
  return { ...item, ...patch };
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "id": "1",
        "displayName": "Old",
        "active": true
      },
      {
        "displayName": "New"
      }
    ],
    "expected": {
      "id": "1",
      "displayName": "New",
      "active": true
    }
  }
];
}
