type BatchResult = { ok: true; id: string } | { ok: false; error: string };

export function projectResultSummary(results: BatchResult[]): { success: number; failure: number } {
  return results.reduce(
    (summary, result) => {
      if (result.ok) summary.success += 1;
      else summary.failure += 1;
      return summary;
    },
    { success: 0, failure: 0 },
  );
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "ok": true,
          "id": "1"
        },
        {
          "ok": false,
          "error": "Bad"
        }
      ]
    ],
    "expected": {
      "success": 1,
      "failure": 1
    }
  }
];
}
