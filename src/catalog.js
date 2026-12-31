import copy from "./copy.json";
const photos = import.meta.glob("./photos/*.webp", {
  eager: true,
  import: "default",
});
export const photo = (id) => photos["./photos/" + id + ".webp"];
export const catalog = [
  "lmp-penne",
  "lmp-fusilli",
  "lmp-macaroni",
  "lmp-spaghetti",
  "p-oregano",
  "p-chilli",
  "p-peri",
  "mc-macaroni",
  "mc-penne",
  "mc-fusilli",
  "mc-spaghetti",
].map((id, i) => {
  const mc = i > 6,
    c = copy[mc ? 3 : 2],
    n = [31, 37, 43, 49, 56, 63, 70, 31, 38, 45, 52][i];
  return {
    id,
    mc,
    brand: c[n - 1],
    name: c[n],
    kind: c[n + 1],
    sizes: c[n + 2].split("·").map((s) => s.trim()),
    href: "#product/" + id,
  };
});

const previews = import.meta.glob("./thumbs/*.webp", { eager: true, import: "default" });
export const thumbnail = id => previews["./thumbs/" + id + ".webp"] || photo(id);
const routeImages = {
  "#home": "cs-09-hero-packs",
  "#la-molina": "cs-10-fork-trio",
  "#seasonings": "cs-10-fork-trio",
  "#miss-crunch": "mc-04-catering",
  "#business": "lm-03-hotel-kitchen",
  "#about": "lm-08-family-flatlay",
};
export function routeImage(hash) {
  return photo(routeImages[hash || "#home"] || catalog.find(p => p.href === hash)?.id);
}
