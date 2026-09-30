type CommentNode = { id: string; replies?: CommentNode[] };

export function commentThreadCount(comments: CommentNode[]): number {
  let count = 0;
  for (const comment of comments) {
    count += 1;
    count += commentThreadCount(comment.replies ?? []);
  }
  return count;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "id": "1",
          "replies": [
            {
              "id": "1a"
            },
            {
              "id": "1b"
            }
          ]
        },
        {
          "id": "2"
        }
      ]
    ],
    "expected": 4
  }
];
}
