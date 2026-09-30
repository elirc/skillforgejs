export const functionName = "temperatureUppercaseLabels";
export const tests = [
  {
    "name": "uppercases labels",
    "args": [
      [
        "open",
        "Done"
      ]
    ],
    "expected": [
      "OPEN",
      "DONE"
    ]
  },
  {
    "name": "handles empty strings",
    "args": [
      [
        ""
      ]
    ],
    "expected": [
      ""
    ]
  },
  {
    "name": "handles empty arrays",
    "args": [
      []
    ],
    "expected": [],
    "hidden": true
  }
];
