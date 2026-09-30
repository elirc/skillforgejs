type AccountCard = { displayName?: string; fallbackName: string };

export function accountFallbackName(card: AccountCard): string {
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
