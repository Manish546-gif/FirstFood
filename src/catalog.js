import seed from "./products.json";
import { request, endpoints } from "./leads";
const photos = import.meta.glob("./photos/*.webp", {
  eager: true,
  import: "default",
});
export const photo = (id) =>
  id?.startsWith("/api/images/") ? id : photos["./photos/" + id + ".webp"];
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
const routeImages = {
  "#home": "cs-09-hero-packs",
  "#la-molina": "cs-10-fork-trio",
  "#seasonings": "cs-10-fork-trio",
  "#miss-crunch": "mc-04-catering",
  "#business": "lm-03-hotel-kitchen",
  "#about": "lm-08-family-flatlay",
};
export function routeImage(hash) {
  return photo(
    routeImages[hash || "#home"] || catalog.find((p) => p.href === hash)?.image,
  );
}
