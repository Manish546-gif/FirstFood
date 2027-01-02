import seed from "../src/products.json" with { type: "json" };
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
function check(test, message = "Invalid request", status = 400) {
  if (!test) throw Object.assign(new Error(message), { status });
}
function str(value, max = 150, required = false) {
  const v = value ?? "";
  check(
    typeof v === "string" && v.length <= max && (!required || v.trim()),
    "Check required fields and lengths",
  );
  return v.trim();
}
function choice(value, options) {
  check(options.includes(value), "Invalid selection");
  return value;
}
function num(value, max = 1e8) {
  if (value == null || value === "") return null;
  check(
    typeof value === "number" ||
      (typeof value === "string" && /^\d+$/.test(value)),
    "Enter a whole number",
  );
  const n = Number(value);
  check(
    Number.isSafeInteger(n) && n >= 0 && n <= max,
    "Enter a valid whole number",
  );
  return n;
}
async function body(req, limit) {
  const reader = req.body?.getReader();
  check(reader);
  let length = 0;
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    check(length <= limit, "Upload too large", 413);
    chunks.push(value);
  }
  return new Blob(chunks);
}
function unpack(row) {
  return {
    ...JSON.parse(row.payload),
    id: row.id,
    rev: row.rev,
    created: row.created,
    updated: row.updated,
  };
}
function product(d) {
  const sizes = d.sizes;
  check(
    Array.isArray(sizes) && sizes.length && sizes.length <= 12,
    "Add at least one size",
  );
  const image = (key) => {
    const v = str(d[key], 90, key === "image");
    check(
      !v || /^(?:[a-z0-9-]+|\/api\/images\/[a-f0-9-]{36})$/.test(v),
      "Invalid image",
    );
    return v;
  };
  return {
    name: str(d.name, 90, true),
    brand: choice(d.brand, ["La Molina", "Miss Crunch"]),
    category: choice(d.category, ["Pasta", "Seasonings"]),
    kind: str(d.kind, 90, true),
    sizes: [...new Set(sizes.map((x) => str(x, 35, true)))],
    image: image("image"),
    alternate: image("alternate"),
    position: num(d.position, 9999) ?? 100,
    active: d.active === true,
    featured: d.featured === true,
    stock: num(d.stock),
    price: num(d.price),
    ...Object.fromEntries(
      [
        "description",
        "ingredients",
        "nutrition",
        "storage",
        "cook",
        "pack",
        "life",
      ].map((k) => [k, str(d[k], 1500)]),
    ),
  };
}
function lead(d) {
  const type = choice(d.type, [
    "product",
    "contact",
    "trade",
    "wholesale",
    "bag",
  ]);
  const email = str(d.Email || d.email, 254).toLowerCase(),
    phone = str(d.Phone, 24);
  if (type !== "trade")
    check(
      str(d["Full name"], 100, true) &&
        /^\+?[0-9]{7,16}$/.test(phone.replaceAll(" ", "")),
      "Enter your name and a valid phone number",
    );
  if (email || ["trade", "wholesale"].includes(type))
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email");
  const fields = {};
  for (const k of [
    "Business name",
    "Business type",
    "City",
    "Products",
    "Monthly volume",
    "Preferred size",
    "Message",
    "product",
    "size",
    "source",
  ]) {
    const v = str(d[k], k === "Message" || k === "product" ? 2500 : 200);
    if (v) fields[k] = v;
  }
  if (type === "contact") check(fields.Message, "Enter a message");
  if (type === "wholesale")
    check(
      fields["Business name"] && fields.City && fields["Business type"],
      "Complete business details",
    );
  if (["product", "bag"].includes(type))
    check(fields.product, "Choose a product");
  return {
    type,
    email,
    phone,
    name: str(d["Full name"], 100) || email,
    fields,
    status: "New",
    owner: "",
    due: "",
    history: [],
  };
}
async function handle(req, env) {
  const url = new URL(req.url),
    path = url.pathname,
    method = req.method,
    h = req.headers;
  const admin =
    !!env.ADMIN_EMAIL &&
    h.get("oai-authenticated-user-email")?.toLowerCase() ===
      env.ADMIN_EMAIL.toLowerCase() &&
    !!h.get("oai-authenticated-user-id");
  const db = env.DB;
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args);
  const find = async (kind, id) => {
    const row = await stmt(
      "SELECT * FROM records WHERE kind=? AND id=?",
      kind,
      id,
    ).first();
    return row && unpack(row);
  };
  const list = async (kind) =>
    (
      await stmt(
        "SELECT * FROM records WHERE kind=? ORDER BY created DESC",
        kind,
      ).all()
    ).results.map(unpack);
  const products = async () => {
    const map = new Map(seed.map((p) => [p.id, { ...p, rev: 0 }]));
    for (const item of await list("products")) map.set(item.id, item);
    return [...map.values()].sort((a, b) => a.position - b.position);
  };
  if (method === "GET" && path === "/api/catalog") {
    const items = (await products())
      .filter((x) => x.active)
      .map(({ stock, rev, created, updated, ...item }) => ({
        ...item,
        available: stock !== 0,
      }));
    return json({
      items,
      admin,
      settings: (await find("settings", "store")) || {},
    });
  }
  if (method === "GET" && path === "/api/stockists") {
    const pin = url.searchParams.get("pin");
    check(/^\d{6}$/.test(pin));
    return json(
      (await list("stockists")).filter((x) => x.active && x.pin === pin),
    );
  }
  if (method === "GET" && /^\/api\/images\/[a-f0-9-]{36}$/.test(path)) {
    const file = await env.BUCKET.get(path.slice(12));
    check(file, "Not found", 404);
    return new Response(file.body, {
      headers: {
        "Content-Type": file.httpMetadata.contentType,
        "Cache-Control": "private,max-age=31536000,immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const intake = path === "/api/leads" && method === "POST";
  if (!intake) check(admin, "Owner access required", 403);
  if (method === "GET" && path === "/api/admin") {
    const [items, leads, orders, stockists, settings] = await Promise.all([
      products(),
      list("leads"),
      list("orders"),
      list("stockists"),
      find("settings", "store"),
    ]);
    return json({
      products: items,
      leads,
      orders,
      stockists,
      settings: settings || { id: "store", rev: 0 },
    });
  }
  check(["POST", "PUT"].includes(method), "Unsupported method", 405);
  check(
    h.get("x-first-foods") === "1" &&
      (!h.has("origin") || h.get("origin") === url.origin),
    "Invalid origin",
    403,
  );
  if (path === "/api/admin/images") {
    const file = await body(req, 3 * 1024 * 1024),
      a = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const mime =
      a[0] === 255 && a[1] === 216 && a[2] === 255
        ? "image/jpeg"
        : a[0] === 137 && a[1] === 80 && a[2] === 78 && a[3] === 71
          ? "image/png"
          : new TextDecoder().decode(a).match(/^RIFF....WEBP/s)
            ? "image/webp"
            : "";
    check(mime, "Use JPG, PNG or WebP");
    const id = crypto.randomUUID();
    await env.BUCKET.put(id, await file.arrayBuffer(), {
      httpMetadata: { contentType: mime },
    });
    return json({ url: "/api/images/" + id }, 201);
  }
  const raw = await body(req, 32000);
  let d;
  try {
    d = JSON.parse(await raw.text());
  } catch {
    check(false);
  }
  check(d && typeof d === "object" && !Array.isArray(d));
  const now = new Date().toISOString();
  async function save(kind, id, data, rev) {
    const payload = JSON.stringify(data);
    check(payload.length < 60000, "Record too large");
    const result = rev
      ? await stmt(
          "UPDATE records SET payload=?, updated=?, rev=rev+1 WHERE kind=? AND id=? AND rev=?",
          payload,
          now,
          kind,
          id,
          rev,
        ).run()
      : await stmt(
          "INSERT OR IGNORE INTO records (id,kind,payload,created,updated) VALUES (?,?,?,?,?)",
          id,
          kind,
          payload,
          now,
          now,
        ).run();
    check(result.meta.changes === 1, "Record changed. Refresh and retry.", 409);
    return json({ id, rev: rev + 1 }, rev ? 200 : 201);
  }
  if (intake) {
    let lines;
    if (d.type === "bag" && d.items !== undefined) {
      check(
        Array.isArray(d.items) && d.items.length > 0 && d.items.length <= 40,
        "Choose between 1 and 40 packs",
      );
      const catalog = new Map((await products()).map((p) => [p.id, p]));
      const seen = new Set();
      lines = d.items.map((line) => {
        const product = catalog.get(line?.productId);
        check(
          product?.active &&
            product.stock !== 0 &&
            product.sizes.includes(line.size),
          "A pack is no longer available. Refresh your enquiry.",
        );
        const quantity = num(line.quantity, 100000);
        const key = JSON.stringify([product.id, line.size]);
        check(
          quantity && !seen.has(key),
          "Check pack quantities and remove duplicate lines",
        );
        seen.add(key);
        return {
          productId: product.id,
          brand: product.brand,
          name: product.name,
          size: line.size,
          quantity,
        };
      });
      d.product = lines
        .map((l) => l.brand + " " + l.name + " " + l.size + " × " + l.quantity)
        .join(", ");
      d.Products = [...new Set(lines.map((l) => l.brand))].join(", ");
    }
    const data = lead(d),
      minute = Math.floor(Date.now() / 60000);
    const key =
      minute +
      ":" +
      (h.get("cf-connecting-ip") ||
        h.get("oai-authenticated-user-id") ||
        "local");
    const [, rate] = await db.batch([
      stmt("DELETE FROM limits WHERE expires<=?", minute),
      stmt(
        "INSERT INTO limits (key,hits,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
        key,
        minute + 2,
      ),
    ]);
    check(
      rate.results[0].hits <= 15,
      "Too many requests. Try again in a minute.",
      429,
    );
    if (data.type === "product") {
      const p = (await products()).find(
        (x) => x.id === data.fields.product && x.active,
      );
      check(p, "Product unavailable");
      data.fields.product = p.brand + " · " + p.name;
    }
    if (lines) data.items = lines;
    return save("leads", crypto.randomUUID(), data, 0);
  }
  const kind = choice(path.split("/")[3], [
    "products",
    "leads",
    "orders",
    "stockists",
    "settings",
  ]);
  check(path === "/api/admin/" + kind);
  const id =
    kind === "settings"
      ? "store"
      : method === "POST"
        ? crypto.randomUUID()
        : str(d.id, 80, true);
  const rev = num(d.rev) ?? 0;
  if (kind === "products") {
    if (!rev && method === "PUT") check(seed.some((x) => x.id === id));
    return save(kind, id, product(d), rev);
  }
  if (kind === "settings") {
    const whatsapp = str(d.whatsapp, 15);
    check(
      !whatsapp || /^\d{8,15}$/.test(whatsapp),
      "Use country code and digits only",
    );
    return save(
      kind,
      id,
      {
        whatsapp,
        announcement: str(d.announcement, 110),
        headline: str(d.headline, 65),
        tagline: str(d.tagline, 90),
        hero:
          str(d.hero, 80).match(/^\/api\/images\/[a-f0-9-]{36}$/)?.[0] || "",
      },
      rev,
    );
  }
  if (kind === "stockists") {
    check(/^\d{6}$/.test(d.pin), "Enter a six-digit PIN");
    return save(
      kind,
      id,
      {
        pin: d.pin,
        name: str(d.name, 100, true),
        address: str(d.address, 350, true),
        phone: str(d.phone, 24),
        active: d.active === true,
      },
      rev,
    );
  }
  if (kind === "leads" && method === "POST") {
    const data = lead({
      type: "contact",
      "Full name": d.name,
      Phone: d.phone,
      Email: d.email,
      Message: d.message,
      Products: choice(d.brand, ["La Molina", "Miss Crunch"]),
      source: choice(d.source, [
        "Phone",
        "WhatsApp",
        "In person",
        "Email",
        "Other",
      ]),
    });
    return save("leads", id, data, 0);
  }
  if (kind === "leads") {
    const item = await find(kind, id);
    check(item && rev, "Lead unavailable", 404);
    const status = choice(d.status, [
        "New",
        "Contacted",
        "Qualified",
        "Quoted",
        "Won",
        "Lost",
        "Closed",
      ]),
      due = ["Won", "Lost", "Closed"].includes(status) ? "" : str(d.due, 10),
      note = str(d.note, 1500);
    if (due) {
      const parsed = new Date(due + "T00:00:00Z");
      check(
        Number.isFinite(parsed.getTime()) &&
          parsed.toISOString().slice(0, 10) === due,
        "Enter a valid follow-up date",
      );
    }
    const owner = str(d.owner, 90);
    item.history.unshift({ at: now, note, status, due, owner });
    return save(kind, id, { ...item, status, due, owner }, rev);
  }
  const old = await find("orders", id);
  const client = await find("leads", str(d.leadId, 80, true));
  check(client && (!old || old.leadId === client.id), "Select a valid lead");
  const p = (await products()).find((x) => x.id === d.productId);
  check(
    p &&
      ((p.active && p.sizes.includes(d.size)) ||
        (old?.productId === p.id && old?.size === d.size)),
    "Select a valid product and size",
  );
  const quantity = num(d.quantity, 100000),
    price = num(d.price);
  check(quantity && price !== null, "Enter quantity and unit price");
  return save(
    kind,
    id,
    {
      leadId: client.id,
      customer: client.name,
      productId: p.id,
      product: p.brand + " " + p.name,
      size: d.size,
      quantity,
      price,
      status: choice(d.status, [
        "Draft",
        "Confirmed",
        "Packed",
        "Shipped",
        "Delivered",
        "Cancelled",
      ]),
      payment: choice(d.payment, ["Unpaid", "Paid", "Refunded"]),
      tracking: str(d.tracking, 180),
      note: str(d.note, 500),
    },
    rev,
  );
}
export async function api(req, env) {
  try {
    return await handle(req, env);
  } catch (error) {
    if (!error.status)
      console.error("Request failed", new URL(req.url).pathname, error.name);
    return json(
      { error: error.status ? error.message : "Service unavailable" },
      error.status || 500,
    );
  }
}
