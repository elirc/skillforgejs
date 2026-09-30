export const functionName = "capitalizeNames";
export const tests = [
  {
    "name": "capitalizes simple names",
    "args": [
      [
        "ada",
        "grace"
      ]
    ],
    "expected": [
      "Ada",
      "Grace"
    ]
  },
  {
    "name": "normalizes mixed case",
    "args": [
      [
        "ALAN",
        "maRgaret"
      ]
    ],
    "expected": [
      "Alan",
      "Margaret"
    ]
  },
  {
    "name": "keeps empty strings empty",
    "args": [
      [
        "",
        "linus"
      ]
    ],
    "expected": [
      "",
      "Linus"
    ],
    "hidden": true
  }
];
