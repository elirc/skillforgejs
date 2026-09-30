type Post = { id: string; liked: boolean; likeCount: number };

export function optimisticLike(post: Post): Post {
  const liked = !post.liked;
  return { ...post, liked, likeCount: post.likeCount + (liked ? 1 : -1) };
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "id": "1",
        "liked": false,
        "likeCount": 10
      }
    ],
    "expected": {
      "id": "1",
      "liked": true,
      "likeCount": 11
    }
  }
];
}
