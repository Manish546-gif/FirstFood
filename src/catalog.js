import seed from "./products.json";
import { request, endpoints } from "./leads";
const photos = import.meta.glob("./photos/*.webp", {
  eager: true,
  import: "default",
});
export const photo = (id) =>
  id?.startsWith("/api/images/")
    ? id
    : art[id] || photos["./photos/" + id + ".webp"];
export const settings = {};
export const catalog = [];
export async function refreshStore() {
  const data = await request("catalog");
  settings.admin = data.admin;
  Object.assign(settings, data.settings);
  endpoints.whatsapp = settings.whatsapp
    ? "https://wa.me/" + settings.whatsapp
    : "";
  setProducts(data.items);
}
function setProducts(items) {
  catalog.splice(
    0,
    catalog.length,
    ...items.map((p) => ({
      ...p,
      mc: p.brand === "Miss Crunch",
      href: "#product/" + p.id,
    })),
  );
}
setProducts(seed);
const previews = import.meta.glob("./thumbs/*.webp", {
  eager: true,
  import: "default",
});
export const thumbnail = (id) =>
  previews["./thumbs/" + id + ".webp"] || photo(id);
export const ids =
  "x lmp-fusilli lmp-penne lmp-spaghetti lmp-macaroni x p-oregano p-chilli p-peri".split(
    " ",
  );
ids.splice(5, 1, "macro");
ids[38] = "mc-fusilli";
ids.push("mc-penne", "mc-macaroni", "mc-spaghetti");
export const pic = (n) => "/editorial/" + n + ".webp";
const art = Object.fromEntries(ids.flatMap((id, i) => [[id, pic(i)]]));
