export function dashboardActiveLinkClass(href: string, currentPath: string): string {
  return href === currentPath ? "link active" : "link";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "/home",
      "/home"
    ],
    "expected": "link active"
  }
];
}
