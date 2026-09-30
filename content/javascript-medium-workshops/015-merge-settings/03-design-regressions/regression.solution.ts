export function mergeSettings(defaults: Record<string, unknown>, overrides: Record<string, unknown>): Record<string, unknown> {
  return { ...defaults, ...overrides };
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "theme": "light",
        "density": "comfortable"
      },
      {
        "theme": "dark"
      }
    ],
    "expected": {
      "theme": "dark",
      "density": "comfortable"
    }
  }
];
}
