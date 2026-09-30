export const functionName = "checkedIdList";
export const tests = [
  {
    "name": "adds checked ids",
    "args": [
      [
        "a"
      ],
      "b",
      true
    ],
    "expected": [
      "a",
      "b"
    ]
  },
  {
    "name": "removes unchecked ids",
    "args": [
      [
        "a",
        "b"
      ],
      "a",
      false
    ],
    "expected": [
      "b"
    ]
  },
  {
    "name": "does not duplicate ids",
    "args": [
      [
        "a"
      ],
      "a",
      true
    ],
    "expected": [
      "a"
    ],
    "hidden": true
  }
];
