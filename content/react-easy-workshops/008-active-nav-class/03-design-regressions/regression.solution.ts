export function activeNavClass(href: string, currentPath: string): string {
  return href === currentPath ? "nav-item active" : "nav-item";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "/problems",
      "/problems"
    ],
    "expected": "nav-item active"
  }
];
}
