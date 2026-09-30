type Toast = { id: string; message: string };

export function limitToastQueue(toasts: Toast[], nextToast: Toast, maxToasts: number): Toast[] {
  return [...toasts, nextToast].slice(-maxToasts);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "id": "1",
          "message": "One"
        }
      ],
      {
        "id": "2",
        "message": "Two"
      },
      3
    ],
    "expected": [
      {
        "id": "1",
        "message": "One"
      },
      {
        "id": "2",
        "message": "Two"
      }
    ]
  }
];
}
