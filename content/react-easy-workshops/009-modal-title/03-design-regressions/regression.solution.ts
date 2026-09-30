type ModalMode = "create" | "edit";

export function modalTitle(mode: ModalMode): string {
  return mode === "create" ? "Create item" : "Edit item";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "create"
    ],
    "expected": "Create item"
  }
];
}
