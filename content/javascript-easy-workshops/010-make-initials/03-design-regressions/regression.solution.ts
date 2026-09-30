export function makeInitials(fullName: string): string {
  return fullName
    .trim()
    .split(" ")
    .filter((part) => part.length > 0)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "Ada Lovelace"
    ],
    "expected": "AL"
  }
];
}
