export const functionName = "dashboardAriaExpanded";
export const tests = [
  {
    "name": "returns true string",
    "args": [
      true
    ],
    "expected": "true"
  },
  {
    "name": "returns false string",
    "args": [
      false
    ],
    "expected": "false"
  },
  {
    "name": "does not return booleans",
    "args": [
      true
    ],
    "expected": "true",
    "hidden": true
  }
];
