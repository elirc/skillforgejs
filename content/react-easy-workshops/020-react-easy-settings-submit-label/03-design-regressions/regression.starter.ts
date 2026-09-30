export function settingsSubmitLabel(saving: boolean): string {
  return saving ? "Saving..." : "Save";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
