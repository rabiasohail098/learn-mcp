// These two public clients are the only metadata authorities for this demo.
// Never turn an arbitrary client_id into an outbound Worker request.
const allowedHosts = new Set(["claude.ai", "chatgpt.com"]);

export const clientMetadata: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (request.method !== "GET" || url.protocol !== "https:" || url.port ||
      url.username || url.password || !allowedHosts.has(url.hostname)) {
    throw new Error("Unsupported client metadata location");
  }
  const headers = new Headers({ Accept: "application/json" });
  const etag = request.headers.get("If-None-Match");
  if (etag) headers.set("If-None-Match", etag);
  const response = await fetch(url, {
    headers, redirect: "manual", signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)]),
  });
  if (response.status >= 300 && response.status < 400 && response.status !== 304) {
    throw new Error("Client metadata redirect refused");
  }
  return response;
};
