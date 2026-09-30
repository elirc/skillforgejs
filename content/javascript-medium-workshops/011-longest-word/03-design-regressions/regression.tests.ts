export const functionName = "longestWord";
export const tests = [
  {
    "name": "finds the longest word",
    "args": [
      "Build small reliable helpers"
    ],
    "expected": "reliable"
  },
  {
    "name": "ignores punctuation",
    "args": [
      "Wait... observability wins!"
    ],
    "expected": "observability"
  },
  {
    "name": "keeps the first tie",
    "args": [
      "alpha bravo"
    ],
    "expected": "alpha",
    "hidden": true
  }
];
