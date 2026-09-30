export function extractDomain(url: string): string {
  let withoutProtocol = url;
  if (withoutProtocol.startsWith("https://")) withoutProtocol = withoutProtocol.slice(8);
  if (withoutProtocol.startsWith("http://")) withoutProtocol = withoutProtocol.slice(7);
  return withoutProtocol.split("/")[0];
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "https://example.com/posts/1"
    ],
    "expected": "example.com"
  }
];
}
