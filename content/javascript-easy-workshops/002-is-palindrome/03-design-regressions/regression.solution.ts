export function isPalindrome(text: string): boolean {
  return text === [...text].reverse().join("");
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "racecar"
    ],
    "expected": true
  }
];
}
