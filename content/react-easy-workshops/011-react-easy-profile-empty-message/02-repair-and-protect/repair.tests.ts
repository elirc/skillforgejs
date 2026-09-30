export const functionName = "profileEmptyMessage";
export const tests = [
  {
    "name": "shows empty message",
    "args": [
      0
    ],
    "expected": "No profile items"
  },
  {
    "name": "hides message when items exist",
    "args": [
      2
    ],
    "expected": ""
  },
  {
    "name": "requires exactly zero",
    "args": [
      1
    ],
    "expected": "",
    "hidden": true
  }
];
