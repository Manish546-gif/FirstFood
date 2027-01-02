export const endpoints = { leads: "/api/leads", whatsapp: "" };
export async function request(path, method = "GET", data) {
  const upload = data instanceof File;
  const r = await fetch("/api/" + path, {
    method,
    headers: {
      "X-First-Foods": "1",
      ...(upload ? {} : { "Content-Type": "application/json" }),
    },
    body: upload ? data : JSON.stringify(data),
  });
  if (!r.headers.get("content-type")?.includes("application/json")) {
    throw Error(
      "The store API is unavailable on this host. Please try again later.",
    );
  }
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Request failed");
  return result;
}
export async function capture(data) {
  await request("leads", "POST", { ...data, source: location.hash || "#home" });
  return "Thank you. Your enquiry has been received.";
}
