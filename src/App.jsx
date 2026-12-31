import HomeLoader from "./HomeLoader";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ReactLenis } from "lenis/react";
import { preload } from "react-dom";
import {
  Search,
  Menu,
  X,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  Eye,
  Scale,
  Boxes,
  Truck,
  MapPin,
  Store,
  ShoppingBasket,
  Globe,
  Utensils,
} from "lucide-react";
import black from "./assets/First Foods Full Logo - black.svg";
import white from "./assets/First Foods Full Logo - white.svg";
import lm from "./assets/La Molina logo.svg";
import mc from "./assets/mc-logo-crop.svg";
import copy from "./copy.json";
import {
  settings,
  refreshStore,
  catalog,
  photo,
  thumbnail,
  routeImage,
} from "./catalog";
import Form from "./Forms";
import { request, endpoints } from "./leads";
import "./App.css";
const Admin = lazy(() => import("./Admin"));
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribeMotion(listener) {
  motionQuery.addEventListener("change", listener);
  return () => motionQuery.removeEventListener("change", listener);
}
function prepareLink(event) {
  if (navigator.connection?.saveData) return;
  const hash = event.target.closest("a")?.hash;
  const image = hash && routeImage(hash);
  if (image) preload(image, { as: "image" });
}
const [home, la, miss, detail, biz, about, buy] = [1, 2, 3, 4, 5, 6, 7].map(
  (k) => copy[k],
);
const nav = {
  "The Kitchen Edit": "#edit",
  "La Molina": "#la-molina",
  "Miss Crunch": "#miss-crunch",
  "For Business": "#business",
  "About Us": "#about",
  "Where to Buy": "#stores",
  Contact: "#contact",
};
const links = Object.entries(nav).map(([name, url]) => (
  <a key={name} href={url}>
    {name}
  </a>
));
function Pic({ id, alt = "", priority = false, small = false }) {
  return (
    <img
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className="photo"
      src={small ? thumbnail(id) : photo(id)}
      alt={alt}
    />
  );
}
function Title({ children, sub }) {
  return (
    <div className="text-center mb-10">
      <h2>{children}</h2>
      {sub && <em>{sub}</em>}
    </div>
  );
}
function Header({ light, open }) {
  const [promo, set] = useState(false);
  return (
    <header className={light ? "overlay" : ""}>
      <div className="promo">
        <button aria-label="Previous announcement" onClick={() => set(!promo)}>
          <ChevronLeft size={15} />
        </button>
        <a href="#wholesale">
          <span className="hidden sm:inline">
            {promo
              ? home[117] + " · "
              : settings.announcement
                ? settings.announcement + " · "
                : home[4].split("Wholesale")[0]}
          </span>
          Wholesale enquiry →
        </a>
        <button aria-label="Next announcement" onClick={() => set(!promo)}>
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="mast">
        <button
          aria-label="Open menu"
          className="lg:hidden absolute left-5"
          onClick={() => open("menu")}
        >
          <Menu />
        </button>
        <a className="brandLink" href="#home">
          <img
            width="110"
            height="50"
            className="brandMark"
            src={light ? white : black}
            alt="First Foods"
          />
        </a>
        <div className="tools">
          <button aria-label="Search" onClick={() => open("search")}>
            <Search />
          </button>
          <button
            aria-label="Enquiry bag"
            className="hidden lg:block"
            onClick={() => open("bag")}
          >
            <ShoppingBag />
          </button>
        </div>
      </div>
      <nav>{links}</nav>
    </header>
  );
}
function Footer() {
  return (
    <footer className="wrap">
      <div className="compactFooter">
        <a href="#home">
          <img width="90" src={white} alt="First Foods" />
        </a>
        <div>{links.slice(1)}</div>
        <small>© 2026 First Foods Product</small>
      </div>
      <div className="grid lg:grid-cols-2 gap-6 pb-9 border-b border-black/15">
        <div>
          <h3>{home[117]}</h3>
          <p>{home[118]}</p>
        </div>
        <Form type="trade" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-8 py-12">
        <div className="col-span-2 md:col-span-1">
          <a href="#home">
            <img width="110" src={black} alt="First Foods" />
          </a>
          <p>{home[123]}</p>
        </div>
        {[
          ["Brands", "La Molina Pasta", "La Molina Seasonings", "Miss Crunch"],
          [
            "For Business",
            "Hotels & caterers",
            "Distributors",
            "Private label",
            "Wholesale enquiry",
          ],
          ["Company", "About Us", "Where to Buy", "Contact"],
        ].map(([title, ...items], i) => (
          <div key={title}>
            <b>{title}</b>
            {items.map((s, j) => (
              <a
                key={s}
                href={
                  nav[s] ||
                  (i === 0
                    ? j
                      ? "#seasonings"
                      : "#la-molina"
                    : j === 3
                      ? "#wholesale"
                      : "#business")
                }
              >
                {s}
              </a>
            ))}
          </div>
        ))}
        <div>
          <b>Contact</b>
          <a href="#contact">Talk to us →</a>
          <a href="#stores">Find a stockist</a>
        </div>
      </div>
      <small>{home[144]}</small>
      {settings.admin && (
        <a className="ownerLink" href="#admin">
          Manage store ↗
        </a>
      )}
    </footer>
  );
}
function Cards({ items, open, children }) {
  return (
    <div className="cards">
      {items.map((p) => (
        <article key={p.id}>
          <a href={p.href}>
            <div className="productVisual overflow-hidden relative">
              <Pic id={p.image} alt={p.name} />
              <img
                className="alternate"
                loading="lazy"
                alt=""
                fetchPriority="low"
                src={thumbnail(p.alternate || p.image)}
              />
              {(p.available === false ||
                p.id === "lmp-penne" ||
                p.id === "mc-macaroni") && (
                <span className="badge">
                  {p.available === false
                    ? "Out of stock"
                    : p.mc
                      ? "5 kg"
                      : "New"}
                </span>
              )}
            </div>
            <b>{p.brand}</b>
            <h3>{p.name}</h3>
            {p.price != null && <p>₹{p.price} per pack</p>}
            <p className="hidden sm:block">{p.kind}</p>
            <p>{p.sizes.join(" · ")}</p>
          </a>
          <button className="btn" onClick={() => open(p)}>
            Enquire
          </button>
        </article>
      ))}
      {children}
    </div>
  );
}
function Banner({ id, children, priority = false }) {
  return (
    <section className="banner" data-photo={id}>
      <Pic id={id} priority={priority} />
      <div>{children}</div>
    </section>
  );
}
const wholesale = (
  <a className="btn outlineBtn" href="#wholesale">
    Wholesale enquiry
  </a>
);
function Commit() {
  return (
    <section className="wrap pale commitments">
      <Title sub={home[97]}>{home[96]}</Title>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-6 text-center">
        {[PackageCheck, Eye, Scale, Boxes, Truck, MapPin].map((Icon, i) => (
          <div key={i}>
            <Icon className="mx-auto mb-5" size={48} strokeWidth={1} />
            <b>{home[99 + i * 2]}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
function Home({ open }) {
  const [brand, set] = useState(false),
    [slide, show] = useState(0);
  const slides = [
    [
      settings.hero || "cs-09-hero-packs",
      home[16],
      settings.headline || home[17],
      settings.tagline || home[18],
      "#la-molina",
    ],
    ["lm-03-hotel-kitchen", "For Business", home[73], home[72], "#business"],
    [
      "lm-07-seasonings-in-use",
      "La Molina",
      "Seasonings",
      la[95],
      "#seasonings",
    ],
    ["lm-08-family-flatlay", "Our brands", home[92], home[79], "#about"],
    ["lm-02-home-kitchen", "La Molina", la[94], la[95], "#stores"],
  ];
  const [id, k, t, s, to] = slides[slide];
  const [pending, setPending] = useState(null);
  const [ready, setReady] = useState([0]);
  function selectSlide(index) {
    setPending(null);
    if (ready.includes(index)) show(index);
    else setPending(index);
  }
  return (
    <>
      <section className="hero" data-slide={slide}>
        {slides.map(
          ([img], i) =>
            (ready.includes(i) || pending === i) && (
              <img
                key={img}
                className="photo"
                src={photo(img)}
                loading="eager"
                onError={() => {
                  if (pending === i) setPending(null);
                }}
                onLoad={() => {
                  if (pending === i) {
                    setReady((list) => [...list, i]);
                    show(i);
                    setPending(null);
                  }
                }}
                fetchPriority="high"
                alt=""
                aria-hidden={slide !== i}
              />
            ),
        )}
        <div key={id + "-text"} className="heroText">
          <b>{k}</b>
          <h1>{t}</h1>
          <em>{s}</em>
          <a className="btn outlineBtn" href={to}>
            Explore the range
          </a>
        </div>
        <div className="dots">
          {slides.map(([img], i) => (
            <button
              key={img}
              aria-label={"Slide " + (i + 1)}
              aria-pressed={i === slide}
              onPointerEnter={() => preload(photo(img), { as: "image" })}
              onClick={() => selectSlide(i)}
            />
          ))}
        </div>
      </section>
      <div className="strip">
        {[
          ...catalog.filter((x) => !x.mc && x.category === "Pasta").slice(0, 4),
          catalog.find((x) => !x.mc && x.category === "Seasonings"),
          catalog.find((x) => x.mc),
        ]
          .filter(Boolean)
          .map((p) => (
            <a
              key={p.id}
              href={
                p.mc
                  ? "#miss-crunch"
                  : p.category === "Seasonings"
                    ? "#seasonings"
                    : p.href
              }
            >
              <Pic id={p.image} />
              {p.mc
                ? "Bulk packs"
                : p.category === "Seasonings"
                  ? "Seasonings"
                  : p.name}
            </a>
          ))}
      </div>
      <section className="wrap range">
        <div className="flex justify-center gap-4 mb-7">
          {["La Molina", "Miss Crunch"].map((name, i) => (
            <button
              key={name}
              onClick={() => set(!!i)}
              className={"btn " + (brand === !!i ? "" : "outlineBtn")}
            >
              {name}
            </button>
          ))}
        </div>
        <Cards
          open={open}
          items={catalog.filter((p) => p.mc === brand && p.featured)}
        />
        <a
          className="block w-fit mx-auto mt-8 underline underline-offset-8"
          href={brand ? "#miss-crunch" : "#la-molina"}
        >
          View all
        </a>
      </section>
      <Banner id="lm-03-hotel-kitchen">
        <em>
          <span className="hidden sm:inline">{home[72]}</span>
          <span className="sm:hidden">{copy[8][44]}</span>
        </em>
        <h1>
          <span className="hidden sm:inline">{home[73]}</span>
          <span className="sm:hidden">{copy[8][45]}</span>
        </h1>
        <p>{home[76]}</p>
        {wholesale}
      </Banner>
      <section className="wrap homeBrands">
        <Title sub={home[79]}>{home[78]}</Title>
        <div className="grid md:grid-cols-2 gap-6 text-center">
          {["lm-08-family-flatlay", "mc-02-range"].map((img, i) => (
            <div key={img} className="brand">
              <a
                className="brandPhoto"
                aria-label={home[84 + i * 5]}
                href={i ? "#miss-crunch" : "#la-molina"}
              >
                <Pic id={img} />
              </a>
              <b>{home[81 + i * 5]}</b>
              <h3>{home[82 + i * 5]}</h3>
              <p>
                <span className="hidden sm:inline">{home[83 + i * 5]}</span>
                <span className="sm:hidden">{copy[8][50 + i * 3]}</span>
              </p>
              <a className="btn" href={i ? "#miss-crunch" : "#la-molina"}>
                {home[84 + i * 5]}
              </a>
            </div>
          ))}
        </div>
      </section>
      <div className="homeStory">
        <Story />
      </div>
      <Commit />
      <section className="wrap" id="edit">
        <Title sub={home[111]}>{home[110]}</Title>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {[
            "cs-10-fork-trio",
            "lm-07-seasonings-in-use",
            "cs-11-branded-plate",
            "mc-04-catering",
          ].map((x, i) => (
            <a
              key={x}
              className="aspect-square overflow-hidden"
              href={
                [
                  "#product/lmp-fusilli",
                  "#seasonings",
                  "#product/lmp-penne",
                  "#miss-crunch",
                ].map((h) =>
                  h.startsWith("#product/") &&
                  !catalog.some((p) => p.href === h)
                    ? "#la-molina"
                    : h,
                )[i]
              }
            >
              <Pic id={x} small />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
function Story({ company = false }) {
  return (
    <section className="wrap split !pt-0">
      <Pic id={company ? "lm-02-home-kitchen" : "cs-13-shipper-cartons"} />
      <div>
        <b>{company ? about[20] : home[91]}</b>
        <h2>{company ? about[21] : home[92]}</h2>
        <p>{company ? about[22] : home[93]}</p>
        {!company && (
          <a className="btn" href="#about">
            About us
          </a>
        )}
      </div>
    </section>
  );
}
function Collection({ crunch, season, open }) {
  const [filter, set] = useState(season ? "Seasonings" : "All"),
    [sort, order] = useState(false),
    c = crunch ? miss : la;
  const items = catalog.filter(
    (p) =>
      p.mc === crunch &&
      (filter === "All" ||
        (filter === "Seasonings") === (p.category === "Seasonings")),
  );
  if (sort) items.sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Banner priority id={crunch ? "mc-04-catering" : "cs-10-fork-trio"}>
        <img
          className="mx-auto max-h-44 object-contain"
          width={crunch ? 260 : 360}
          src={crunch ? mc : lm}
          alt={crunch ? "Miss Crunch" : "La Molina"}
        />
        <em>{c[18]}</em>
        <b>{c[19]}</b>
      </Banner>
      <section className="wrap collectionGrid">
        <a href="#home">{c[20]}</a>
        <div className="flex flex-wrap gap-6 mt-7 pb-5 mb-12 border-b border-black/20">
          {(crunch ? ["All", "Pasta"] : ["All", "Pasta", "Seasonings"]).map(
            (v) => (
              <button
                className={filter === v ? "underline underline-offset-8" : ""}
                key={v}
                onClick={() => set(v)}
              >
                {v} (
                {
                  catalog.filter(
                    (p) => p.mc === crunch && (v === "All" || p.category === v),
                  ).length
                }
                )
              </button>
            ),
          )}
          <span className="ml-auto hidden md:block">
            Size: {[...new Set(items.flatMap((p) => p.sizes))].join(" · ")}
          </span>
          <button onClick={() => order(!sort)}>
            Sort: {sort ? "A–Z" : "Featured"} ↓
          </button>
        </div>
        <Cards items={items} open={open}>
          {!crunch && filter === "All" && (
            <a className="tile" href="#packs">
              <Pic id="lm-05-500g-in-hand" />
              <div>
                {la[76]}
                <span className="btn outlineBtn">Pack sizes</span>
              </div>
            </a>
          )}
        </Cards>
      </section>
      {crunch ? (
        <>
          <section className="wrap pale">
            <Title sub={c[57]}>{c[56]}</Title>
            <div className="sizePhoto">
              <Pic id="mc-03-sizes" />
            </div>
            <div className="grid grid-cols-3 text-center gap-5 mt-6">
              {[60, 63, 65].map((n, i) => (
                <a href={i ? "#wholesale" : "#stores"} key={n}>
                  <h3>{c[n]}</h3>
                  {c[n + 1]}
                </a>
              ))}
            </div>
          </section>
          <Banner id="mc-05-wholesale">
            <em>{c[67]}</em>
            <h1>{c[68]}</h1>
            {wholesale}
          </Banner>
        </>
      ) : (
        <>
          <section className="wrap split" id="packs">
            <div>
              <b>{c[78]}</b>
              <h2>{c[79]}</h2>
              <p>{c[80]}</p>
              <div className="flex gap-6">
                {[82, 85, 88].map((n) => (
                  <div key={n}>
                    <h3>{c[n]}</h3>
                    {c[n + 1]}
                  </div>
                ))}
              </div>
              <a className="btn" href="#stores">
                {c[90]}
              </a>
            </div>
            <Pic id="cs-11-branded-plate" />
          </section>
          <Banner id="lm-02-home-kitchen">
            <h1>{c[94]}</h1>
            <em>{c[95]}</em>
            <a className="btn outlineBtn" href="#stores">
              {c[96]}
            </a>
          </Banner>
        </>
      )}
    </>
  );
}
function Product({ p, open, add }) {
  const [size, set] = useState(p.sizes[0]),
    [img, show] = useState(p.image);
  const gallery = [
    ...new Set(
      [
        p.image,
        p.alternate,
        ...(p.mc
          ? ["mc-02-range", "mc-03-sizes", "mc-04-catering"]
          : p.category === "Seasonings"
            ? ["lm-07-seasonings-in-use"]
            : ["lm-02-home-kitchen", "lm-05-500g-in-hand", "cs-10-fork-trio"]),
      ].filter(Boolean),
    ),
  ].slice(0, 4);
  return (
    <section className="wrap productPage">
      <div className="product">
        <div className="flex gap-3">
          {gallery.map((id) => (
            <button
              key={id}
              aria-label={"View " + id}
              onClick={() => show(id)}
              className={id === img ? "ring-1" : ""}
            >
              <Pic id={id} small />
            </button>
          ))}
        </div>
        <div className="aspect-[4/5]">
          <Pic priority id={img} alt={p.name} />
        </div>
        <div>
          <b>{p.brand}</b>
          <h1>{p.name}</h1>
          <em>{p.kind}</em>
          {p.price != null && <p>₹{p.price} per pack</p>}
          {p.available === false && <p>Out of stock · Ask about restocking</p>}
          <hr />
          <b>Size</b>
          <div
            className="sizeOptions flex gap-3"
            role="group"
            aria-label="Pack size"
          >
            {p.sizes.map((s) => (
              <button
                key={s}
                aria-pressed={size === s}
                onClick={() => set(s)}
                className={"btn " + (size === s ? "" : "outlineBtn")}
              >
                {s}
              </button>
            ))}
          </div>
          <dl className="specs">
            {[28, 30, 32].map((n) => (
              <div key={n}>
                <dt>{detail[n]}</dt>
                <dd>
                  {p[{ 28: "cook", 30: "pack", 32: "life" }[n]] ||
                    (n === 30 && p.kind === "Durum wheat pasta"
                      ? detail[n + 1]
                      : "On enquiry")}
                </dd>
              </div>
            ))}
          </dl>
          <button className="btn w-full" onClick={() => open({ ...p, size })}>
            Enquire to buy
          </button>
          <button
            className="btn outlineBtn w-full"
            onClick={() => add(p, size)}
          >
            Add to enquiry bag
          </button>
          {endpoints.whatsapp && (
            <a className="btn" href={endpoints.whatsapp}>
              WhatsApp us
            </a>
          )}
          <p>{detail[36]}</p>
          <div className="mt-8">
            {["Description", "Ingredients", "Nutrition", "Storage"].map(
              (name, i) => (
                <details key={name} open={!i}>
                  <summary>{name}</summary>
                  {p[name.toLowerCase()] ||
                    (i
                      ? "Please enquire for confirmed specifications."
                      : p.brand + " " + p.name + " · " + p.kind + " · " + size)}
                </details>
              ),
            )}
          </div>
        </div>
      </div>
      <Title>{detail[51]}</Title>
      <Cards
        open={open}
        items={catalog
          .filter((x) => x !== p)
          .sort((a, b) => Number(b.mc === p.mc) - Number(a.mc === p.mc))
          .slice(0, 4)}
      />
    </section>
  );
}
function Steps({ company = false }) {
  const c = company ? about : biz;
  return (
    <section className="wrap pale">
      <Title>{company ? c[24] : c[35]}</Title>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {(company ? [27, 31, 35, 39] : [36, 39, 42, 45]).map((n) => (
          <div key={n}>
            <h2>{c[n]}</h2>
            <h3>{c[n + 1]}</h3>
            <p>{c[n + 2]}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
function Business() {
  return (
    <>
      <Banner priority id="lm-03-hotel-kitchen">
        <em>{biz[17]}</em>
        <h1>{biz[18]}</h1>
        <a className="btn outlineBtn" href="#wholesale">
          {biz[19]}
        </a>
      </Banner>
      <section className="wrap">
        <Title sub={biz[21]}>{biz[20]}</Title>
        <div className="grid md:grid-cols-3 gap-7">
          {["mc-04-catering", "mc-05-wholesale", "lm-04-retail-shelf"].map(
            (id, i) => (
              <a href="#wholesale" key={id}>
                <div className="aspect-[4/3] mb-6">
                  <Pic id={id} small />
                </div>
                <h3>{biz[23 + i * 4]}</h3>
                <p>{biz[24 + i * 4]}</p>
                <b>Enquire →</b>
              </a>
            ),
          )}
        </div>
      </section>
      <Steps />
      <section className="wrap overflow-auto">
        <Title sub={biz[49]}>{biz[48]}</Title>
        <table className="min-w-xl w-full">
          {[51, 56, 61, 66].map((n) => (
            <tbody key={n}>
              <tr>
                {[0, 1, 2, 3].map((j) => (
                  <td key={j}>{biz[n + j]}</td>
                ))}
              </tr>
            </tbody>
          ))}
        </table>
      </section>
      <section className="wrap split pale" id="wholesale">
        <div>
          <b>{biz[72]}</b>
          <h2>{biz[73]}</h2>
          <p>{biz[74]}</p>
        </div>
        <Form type="wholesale" />
      </section>
    </>
  );
}
function About() {
  return (
    <>
      <section className="wrap text-center companyIntro">
        <b>{about[15]}</b>
        <h1>{about[16]}</h1>
        <em>{about[17]}</em>
        <div className="aspect-[2.14] mt-14">
          <Pic priority id="lm-08-family-flatlay" />
        </div>
      </section>
      <Story company />
      <Steps company />
      <section className="wrap">
        <Title>{about[42]}</Title>
        <div className="grid sm:grid-cols-2 gap-10 text-center">
          {[lm, mc].map((logo, i) => (
            <a key={logo} href={i ? "#miss-crunch" : "#la-molina"}>
              <img className="h-24 mx-auto mb-6" src={logo} alt="" />
              {about[45 + i * 3]}
              <h3>{about[49 + i]}</h3>
            </a>
          ))}
        </div>
      </section>
      <Commit />
      <section className="wrap text-center">
        <h2>{about[66]}</h2>
        {wholesale}
      </section>
    </>
  );
}
function Stores() {
  const [pin, set] = useState(""),
    [shops, found] = useState([]);
  return (
    <>
      <section className="wrap text-center channels">
        <h1>{buy[15]}</h1>
        <em>{buy[16]}</em>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-16 text-left">
          {[Store, ShoppingBasket, Globe, Utensils].map((Icon, i) => (
            <a
              key={i}
              className="pale p-7"
              href={i === 3 ? "#wholesale" : "#contact"}
            >
              <Icon size={38} strokeWidth={1} className="mb-12" />
              <h3>{buy[19 + i * 5]}</h3>
              <p>{buy[20 + i * 5]}</p>
              <b>{i === 3 ? buy[36] : "Check availability →"}</b>
            </a>
          ))}
        </div>
      </section>
      <section className="wrap stockists text-center">
        <Title>{buy[37]}</Title>
        <form
          className="trade mx-auto"
          onSubmit={async (e) => {
            e.preventDefault();
            const code = e.target.pin.value;
            set("Searching…");
            found([]);
            try {
              const results = await request("stockists?pin=" + code);
              found(results);
              set(
                results.length
                  ? "Stockists in " + code
                  : "No listed stockists in " + code,
              );
            } catch {
              set("Search unavailable");
            }
          }}
        >
          <input
            name="pin"
            aria-label="Pincode"
            required
            pattern="[0-9]{6}"
            placeholder={buy[39]}
          />
          <button className="btn">Search</button>
        </form>
        {pin && (
          <p role="status">
            {pin}.{" "}
            <a href="#contact" className="underline">
              Ask about availability
            </a>
          </p>
        )}
        {shops.map((shop) => (
          <p key={shop.id}>
            <strong>{shop.name}</strong> · {shop.address} · {shop.phone}
          </p>
        ))}
        <div className="stockMap" aria-label="Stockist map placeholder">
          {[
            [17, 35],
            [36, 52],
            [55, 26],
            [71, 69],
            [84, 82],
          ].map(([x, y]) => (
            <MapPin
              aria-hidden="true"
              key={x}
              size={36}
              style={{ position: "absolute", left: x + "%", top: y + "%" }}
            />
          ))}
          <span>Stockist locations coming soon</span>
        </div>
      </section>
      <section className="wrap split" id="contact">
        <div>
          <b>Contact</b>
          <h2>{buy[94]}</h2>
          <p>Ask us about local availability or product details.</p>
        </div>
        <Form type="contact" />
      </section>
    </>
  );
}
function Panel({ open, mode, close, bag, update }) {
  const ref = useRef(null),
    [query, set] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current || e.target.closest("a")) close();
      }}
    >
      <div className="p-7">
        <button aria-label="Close" className="float-right" onClick={close}>
          <X />
        </button>
        {mode === "menu" ? (
          <div className="menu">
            {links}
            <button className="btn" onClick={() => open("bag")}>
              Enquiry bag ({bag.length})
            </button>
          </div>
        ) : mode === "search" ? (
          <>
            <h3>Search</h3>
            <input
              autoFocus
              placeholder="Search the range"
              value={query}
              onChange={(e) => set(e.target.value)}
            />
            <div className="results">
              {catalog
                .filter((p) =>
                  (p.name + " " + p.brand + " " + p.kind)
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()),
                )
                .map((p) => (
                  <a href={p.href} key={p.id}>
                    <img width="60" src={photo(p.image)} alt="" />
                    {p.brand} · {p.name}
                  </a>
                ))}
            </div>
          </>
        ) : mode === "bag" ? (
          <>
            <h3>Enquiry bag</h3>
            {bag.length ? (
              <>
                {bag.map((x) => (
                  <p key={x}>
                    {x}{" "}
                    <button onClick={() => update(bag.filter((y) => y !== x))}>
                      ×
                    </button>
                  </p>
                ))}
                <Form type="bag" key={bag.join()} product={bag.join(", ")} />
              </>
            ) : (
              <p>Add a product from its detail page.</p>
            )}
          </>
        ) : (
          <>
            <h3>{mode.name}</h3>
            <p>
              {mode.brand} · {mode.size || mode.sizes.join(" / ")}
            </p>
            <Form
              type="product"
              product={mode.id}
              size={mode.size || mode.sizes.join(" / ")}
            />
          </>
        )}
      </div>
    </dialog>
  );
}
export default function App() {
  const [route, go] = useState(location.hash || "#home"),
    [mode, open] = useState(null),
    [bag, update] = useState([]);
  const scrollRef = useRef(null);
  const reduce = useSyncExternalStore(
    subscribeMotion,
    () => motionQuery.matches,
  );
  useEffect(() => {
    const events = ["pointerover", "focusin", "pointerdown"];
    events.forEach((name) => document.addEventListener(name, prepareLink));
    return () =>
      events.forEach((name) => document.removeEventListener(name, prepareLink));
  }, []);
  useEffect(() => {
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    function change() {
      open(null);
      go(location.hash || "#home");
    }
    window.addEventListener("hashchange", change);
    return () => {
      history.scrollRestoration = restoration;
      window.removeEventListener("hashchange", change);
    };
  }, []);
  useLayoutEffect(() => {
    // Cancel momentum before moving to the new page or its named section.
    const lenis = scrollRef.current?.lenis;
    lenis?.reset();
    const target = document.getElementById(route.slice(1));
    const top = target
      ? target.getBoundingClientRect().top + window.scrollY
      : 0;
    window.scrollTo({ top, left: 0, behavior: "instant" });
    lenis?.resize();
  }, [route]);
  if (route === "#admin")
    return (
      <Suspense fallback={<p className="p-8">Opening workspace…</p>}>
        <Admin refreshStore={refreshStore} />
      </Suspense>
    );
  const product = catalog.find((p) => p.href === route);
  function add(p, size) {
    update([...new Set([...bag, p.brand + " " + p.name + " · " + size])]);
    open("bag");
  }
  const pages = {
    "#packs": <Collection open={open} />,
    "#la-molina": <Collection open={open} />,
    "#seasonings": <Collection season open={open} />,
    "#miss-crunch": <Collection crunch open={open} />,
    "#business": <Business />,
    "#wholesale": <Business />,
    "#about": <About />,
    "#stores": <Stores />,
    "#contact": <Stores />,
  };
  const content = product ? (
    <Product p={product} open={open} add={add} />
  ) : (
    pages[route] ||
    (route.startsWith("#product/") && (
      <section className="wrap">
        <h2>Product unavailable</h2>
        <a href="#home">Return to the range</a>
      </section>
    ))
  );
  return (
    <>
      {!reduce && (
        <ReactLenis
          ref={scrollRef}
          root
          options={{
            lerp: 0.085,
            wheelMultiplier: 0.72,
            anchors: false,
            allowNestedScroll: true,
          }}
        />
      )}
      {route === "#home" && !reduce && <HomeLoader />}
      <Header light={!content} open={open} />
      <main key={route}>{content || <Home open={open} />}</main>
      <Footer />
      {mode && (
        <Panel
          open={open}
          mode={mode}
          close={() => open(null)}
          bag={bag}
          update={update}
        />
      )}
    </>
  );
}
