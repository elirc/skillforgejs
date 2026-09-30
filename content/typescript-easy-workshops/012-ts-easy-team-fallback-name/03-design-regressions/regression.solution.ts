type TeamCard = { displayName?: string; fallbackName: string };

export function teamFallbackName(card: TeamCard): string {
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
