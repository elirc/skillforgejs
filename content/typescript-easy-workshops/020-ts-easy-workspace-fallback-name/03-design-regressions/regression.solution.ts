type WorkspaceCard = { displayName?: string; fallbackName: string };

export function workspaceFallbackName(card: WorkspaceCard): string {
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
