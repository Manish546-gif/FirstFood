import test from "node:test";
import assert from "node:assert/strict";
import { database } from "./local.mjs";
import { api } from "./api.mjs";
const files = new Map();
const env = {
  DB: database(),
  ADMIN_EMAIL: "owner@test.dev",
  BUCKET: {
    put: (k, body, opts) => files.set(k, { ...opts, body }),
    get: (k) => files.get(k),
  },
};
async function run(
  path,
  method = "GET",
  data,
  code = 200,
  admin = true,
  origin = "https://store.test",
) {
  const headers = {
    "X-First-Foods": "1",
    origin,
    "oai-authenticated-user-id": "1",
    "oai-authenticated-user-email": admin ? env.ADMIN_EMAIL : "guest@test.dev",
  };
  const r = await api(
    new Request("https://store.test/api/" + path, {
      method,
      headers,
      body: data instanceof Uint8Array ? data : JSON.stringify(data),
    }),
    env,
  );
  assert.equal(r.status, code, path);
  return r.headers.get("Content-Type").startsWith("image")
    ? r.arrayBuffer()
    : r.json();
}
test("owner boundary, origin and input checks", async () => {
  await run("admin", "GET", undefined, 403, false);
  await run("admin/products", "POST", {}, 403, false);
  await run("admin/settings", "PUT", {}, 403, true, "https://other.test");
  await run("leads", "POST", { type: "contact" }, 400);
  await run("admin/images", "POST", new Uint8Array([1, 2, 3]), 400);
});
test("catalog create, edit, stale update, archive and restore", async () => {
  const seed = await run("catalog");
  assert.equal(seed.items.length, 11);
  const data = { ...seed.items[0], name: "Test", stock: 10 };
  const { id } = await run("admin/products", "POST", data, 201);
  const change = { ...data, id, active: false, rev: 1 };
  await run("admin/products", "PUT", change);
  await run("admin/products", "PUT", change, 409);
  assert.equal((await run("catalog")).items.length, 11);
  await run("admin/products", "PUT", { ...change, rev: 2, active: true });
  assert.equal((await run("catalog")).items.length, 12);
});
test("five enquiry flows, notes, order and customer history", async () => {
  const person = {
    "Full name": "Demo",
    Phone: "+919999999999",
    Email: "user@test.dev",
    Message: "Hi",
    "Business name": "B",
    "Business type": "Retail",
    City: "Jaipur",
    product: "lmp-penne",
  };
  for (const type of ["trade", "product", "wholesale", "contact", "bag"])
    await run("leads", "POST", { ...person, type }, 201, false);
  const { leads } = await run("admin");
  assert.equal(leads.length, 5);
  await run("admin/leads", "PUT", {
    ...leads[0],
    status: "Quoted",
    note: "Sent quote",
  });
  await run(
    "admin/orders",
    "POST",
    {
      leadId: leads[0].id,
      productId: "lmp-penne",
      size: "1 kg",
      quantity: 5,
      price: 120,
      status: "Confirmed",
      payment: "Unpaid",
    },
    201,
  );
  const a = await run("admin");
  assert.equal(a.orders[0].quantity, 5);
  assert.equal(a.leads[0].history.length, 1);
});
test("image persistence, settings and stockists", async () => {
  const data = new Uint8Array([255, 216, 255, 9]);
  const { url } = await run("admin/images", "POST", data, 201);
  assert.deepEqual(new Uint8Array(await run(url.slice(5))), data);
  await run("admin/settings", "PUT", { headline: "Test" }, 201);
  await run(
    "admin/stockists",
    "POST",
    { name: "Store", pin: "302001", address: "Jaipur", active: true },
    201,
  );
  assert.equal((await run("stockists?pin=302001")).length, 1);
  assert.equal((await run("catalog")).settings.headline, "Test");
});
test("catalog-backed enquiries preserve both brands and reject invalid lines", async () => {
  const payload = {
    type: "bag",
    "Full name": "Buyer",
    Phone: "9876543210",
    product: "forged",
    items: [
      { productId: "lmp-fusilli", size: "500 g", quantity: 2, name: "forged" },
      { productId: "mc-penne", size: "5 kg", quantity: 4 },
    ],
  };
  const { id } = await run("leads", "POST", payload, 201, false);
  const x = (await run("admin")).leads.find((l) => l.id === id);
  assert.equal(x.items[0].name, "Fusilli");
  assert.equal(x.items[1].quantity, 4);
  assert.equal(x.fields.Products, "La Molina, Miss Crunch");
  assert.match(x.fields.product, /Miss Crunch Penne 5 kg × 4/);
  for (const patch of [
    { size: "bogus" },
    { quantity: 0 },
    { quantity: true },
    { productId: "missing" },
  ])
    await run(
      "leads",
      "POST",
      { ...payload, items: [{ ...payload.items[0], ...patch }] },
      400,
      false,
    );
});
test("manual CRM leads are owner-only, with valid reminders and conflict protection", async () => {
  const contact = {
    name: "Retailer",
    phone: "9876543210",
    message: "Quote",
    source: "Phone",
    brand: "Miss Crunch",
  };
  await run("admin/leads", "POST", contact, 403, false);
  const x = await run("admin/leads", "POST", contact, 201);
  const change = { ...x, status: "Quoted", due: "2027-02-29", note: "Called" };
  await run("admin/leads", "PUT", change, 400);
  change.due = "2027-02-28";
  await run("admin/leads", "PUT", change);
  await run("admin/leads", "PUT", change, 409);
  await run("admin/leads", "PUT", {
    ...change,
    rev: 2,
    status: "Won",
    note: "Confirmed",
  });
  const lead = (await run("admin")).leads.find((l) => l.id === x.id);
  assert.equal(lead.due, "");
  assert.equal(lead.history[1].note, "Called");
});
