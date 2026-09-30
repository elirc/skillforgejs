export const functionName = "anagramCheck";
export const tests = [
  {
    "name": "detects anagrams",
    "args": [
      "listen",
      "silent"
    ],
    "expected": true
  },
  {
    "name": "rejects different letters",
    "args": [
      "apple",
      "apply"
    ],
    "expected": false
  },
  {
    "name": "rejects different lengths",
    "args": [
      "rat",
      "tarp"
    ],
    "expected": false,
    "hidden": true
  }
];
