export const functionName = "dashboardSubmitLabel";
export const tests = [
  {
    "name": "shows saving text",
    "args": [
      true
    ],
    "expected": "Saving..."
  },
  {
    "name": "shows default text",
    "args": [
      false
    ],
    "expected": "Save"
  },
  {
    "name": "returns exact copy",
    "args": [
      true
    ],
    "expected": "Saving...",
    "hidden": true
  }
];
