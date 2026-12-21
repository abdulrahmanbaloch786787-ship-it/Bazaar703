import { getStore } from "@netlify/blobs";

const json = (data, status = 200) => Response.json(data, { status });
const isAmazon = (u) => {
  try {
    const { protocol, hostname } = new URL(u);
    return protocol === "https:" &&
      /(^|\.)(amzn\.to|amzn\.in|amazon\.(com|in|ae|sa|co\.uk|ca|de))$/.test(hostname);
  } catch { return false; }
};

export default async (req) => {
  const store = getStore({ name: "bazaar703", consistency: "strong" });
  const list = (await store.get("products", { type: "json" })) || [];
  if (req.method === "GET") return json(list);

  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || req.headers.get("x-admin-password") !== encodeURIComponent(pass))
    return json({ error: "Wrong password" }, 401);

  const body = await req.json().catch(() => ({}));
  if (req.method === "POST") {
    const { title, link, image = "", about = "" } = body;
    if (!title || !isAmazon(link)) return json({ error: "Title and Amazon link required" }, 400);
    if (image && !image.startsWith("https://")) return json({ error: "Image link must start with https://" }, 400);
    list.unshift({ id: crypto.randomUUID(), title, link, image, about });
  } else if (req.method === "DELETE") {
    const i = list.findIndex((p) => p.id === body.id);
    if (i > -1) list.splice(i, 1);
  } else return json({ error: "Not allowed" }, 405);

  await store.setJSON("products", list);
  return json(list);
};

export const config = { path: "/api/products" };
