export const functionName = "selectThemeClass";
export const tests = [
  {
    "name": "returns dark class",
    "args": [
      "dark"
    ],
    "expected": "theme-dark"
  },
  {
    "name": "returns light class",
    "args": [
      "light"
    ],
    "expected": "theme-light"
  },
  {
    "name": "defaults to system",
    "args": [
      null
    ],
    "expected": "theme-system",
    "hidden": true
  }
];
