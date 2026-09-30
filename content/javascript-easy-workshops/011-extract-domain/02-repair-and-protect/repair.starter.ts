export function extractDomain(url: string): string {
  let withoutProtocol = url;
  if (withoutProtocol.startsWith("https://")) withoutProtocol = withoutProtocol.slice(9);
  if (withoutProtocol.startsWith("http://")) withoutProtocol = withoutProtocol.slice(7);
  return withoutProtocol.split("/")[0];
}
