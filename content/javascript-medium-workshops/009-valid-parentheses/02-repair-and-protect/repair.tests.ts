export const functionName = "validParentheses";
export const tests = [
  {
    "name": "accepts nested pairs",
    "args": [
      "({[]})"
    ],
    "expected": true
  },
  {
    "name": "rejects mismatched pairs",
    "args": [
      "([)]"
    ],
    "expected": false
  },
  {
    "name": "rejects unclosed brackets",
    "args": [
      "(()"
    ],
    "expected": false,
    "hidden": true
  }
];
