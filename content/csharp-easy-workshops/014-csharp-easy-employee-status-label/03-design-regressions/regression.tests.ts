export const functionName = "employeeStatusLabel";
export const tests = [
  {
    "name": "labels active values",
    "args": [
      true
    ],
    "expected": "Active"
  },
  {
    "name": "labels inactive values",
    "args": [
      false
    ],
    "expected": "Inactive"
  },
  {
    "name": "returns exact casing",
    "args": [
      true
    ],
    "expected": "Active",
    "hidden": true
  }
];
