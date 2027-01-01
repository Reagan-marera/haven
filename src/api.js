const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function fileUrl(path) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return API + path;
}

export async function api(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });

  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }

  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}
