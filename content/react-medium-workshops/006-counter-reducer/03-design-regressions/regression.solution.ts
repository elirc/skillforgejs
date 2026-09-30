type CounterAction = { type: "increment" } | { type: "decrement" } | { type: "reset" };

export function counterReducer(count: number, action: CounterAction): number {
  if (action.type === "increment") return count + 1;
  if (action.type === "decrement") return count - 1;
  return 0;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      2,
      {
        "type": "increment"
      }
    ],
    "expected": 3
  }
];
}
