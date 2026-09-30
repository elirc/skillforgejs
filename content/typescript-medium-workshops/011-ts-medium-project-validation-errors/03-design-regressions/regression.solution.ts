type FormInput = { name: string; tags: string[] };

export function projectValidationErrors(input: FormInput): string[] {
  const errors: string[] = [];
  if (input.name.trim().length === 0) errors.push("Name is required");
  if (input.tags.length === 0) errors.push("Choose at least one tag");
  return errors;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "name": "Alpha",
        "tags": [
          "one"
        ]
      }
    ],
    "expected": []
  }
];
}
