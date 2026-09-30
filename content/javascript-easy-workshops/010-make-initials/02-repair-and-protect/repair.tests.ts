export const functionName = "makeInitials";
export const tests = [
  {
    "name": "builds two initials",
    "args": [
      "Ada Lovelace"
    ],
    "expected": "AL"
  },
  {
    "name": "handles extra spaces",
    "args": [
      "  grace   hopper  "
    ],
    "expected": "GH"
  },
  {
    "name": "handles one name",
    "args": [
      "prince"
    ],
    "expected": "P",
    "hidden": true
  }
];
