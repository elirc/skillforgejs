type UserCard = { displayName?: string; fallbackName: string };

export function userFallbackName(card: UserCard): string {
  return card.displayName ?? card.fallbackName;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "displayName": "",
        "fallbackName": "Fallback"
      }
    ],
    "expected": ""
  }
];
}
