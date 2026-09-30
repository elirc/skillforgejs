export const functionName = "counterReducer";
export const tests = [
  {
    "name": "increments",
    "args": [
      2,
      {
        "type": "increment"
      }
    ],
    "expected": 3
  },
  {
    "name": "decrements",
    "args": [
      2,
      {
        "type": "decrement"
      }
    ],
    "expected": 1
  },
  {
    "name": "resets",
    "args": [
      9,
      {
        "type": "reset"
      }
    ],
    "expected": 0,
    "hidden": true
  }
];
