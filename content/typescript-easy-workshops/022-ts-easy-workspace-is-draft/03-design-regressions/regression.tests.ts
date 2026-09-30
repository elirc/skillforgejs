export const functionName = "workspaceIsDraft";
export const tests = [
  {
    "name": "accepts draft",
    "args": [
      "draft"
    ],
    "expected": true
  },
  {
    "name": "rejects published",
    "args": [
      "published"
    ],
    "expected": false
  },
  {
    "name": "rejects archived",
    "args": [
      "archived"
    ],
    "expected": false,
    "hidden": true
  }
];
