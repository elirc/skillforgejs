export function findMissingLetters(text: string): string {
  const seen = new Set(text.toLowerCase());
  let missing = "";
  for (const letter of "abcdefghijklmnopqrstuvwxyz") {
    if (!seen.has(letter)) missing += letter;
  }
  return missing;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "abc xyz"
    ],
    "expected": "defghijklmnopqrstuvw"
  }
];
}
