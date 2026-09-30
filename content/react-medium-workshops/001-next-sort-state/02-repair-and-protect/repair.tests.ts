export const functionName = "nextSortState";
export const tests = [
  {
    "name": "none becomes ascending",
    "args": [
      "none"
    ],
    "expected": "asc"
  },
  {
    "name": "ascending becomes descending",
    "args": [
      "asc"
    ],
    "expected": "desc"
  },
  {
    "name": "descending clears sorting",
    "args": [
      "desc"
    ],
    "expected": "none",
    "hidden": true
  }
];
