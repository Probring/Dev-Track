export async function api(path: string, post = false, signal?: AbortSignal) {
  const res = await fetch("/api/" + path, {
    method: post ? "POST" : "GET",
    cache: "no-store",
    signal,
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Request failed");
  return data;
}
