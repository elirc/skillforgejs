export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  return `${name[0]}***@${domain}`;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "ada@example.com"
    ],
    "expected": "a***@example.com"
  }
];
}
