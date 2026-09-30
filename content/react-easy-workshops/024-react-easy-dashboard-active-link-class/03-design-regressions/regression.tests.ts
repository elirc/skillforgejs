export const functionName = "dashboardActiveLinkClass";
export const tests = [
  {
    "name": "marks exact matches active",
    "args": [
      "/home",
      "/home"
    ],
    "expected": "link active"
  },
  {
    "name": "leaves other links inactive",
    "args": [
      "/settings",
      "/home"
    ],
    "expected": "link"
  },
  {
    "name": "requires exact match",
    "args": [
      "/home",
      "/home/profile"
    ],
    "expected": "link",
    "hidden": true
  }
];
