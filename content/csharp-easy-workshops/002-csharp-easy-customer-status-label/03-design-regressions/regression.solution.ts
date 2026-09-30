export function customerStatusLabel(isActive: boolean): string {
  return isActive ? "Active" : "Inactive";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      true
    ],
    "expected": "Active"
  }
];
}
