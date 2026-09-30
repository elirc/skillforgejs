export function checkedIdList(selectedIds: string[], id: string, checked: boolean): string[] {
  if (checked) return selectedIds.includes(id) ? selectedIds : [...selectedIds, id];
  return selectedIds.filter((selectedId) => selectedId !== id);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        "a"
      ],
      "b",
      true
    ],
    "expected": [
      "a",
      "b"
    ]
  }
];
}
