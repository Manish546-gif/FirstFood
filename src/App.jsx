import {
  lazy,
  Suspense,
  useState,
  useLayoutEffect,
  createContext,
  useContext,
} from "react";
import { connectMarker } from "./scrollMarker";
import Lenis from "lenis";
import { ArrowRight } from "lucide-react";
import { catalog, settings, photo, ids, pic, refreshStore } from "./catalog";
import { capture, request, endpoints } from "./leads";
import logo from "./assets/La Molina logo.svg";
import HomeLoader from "./HomeLoader";
import copy from "./editorial.json";
import "./App.css";
import "./Editorial.css";
const Admin = lazy(() => import("./Admin"));
const Store = createContext(null);
const useShop = () => useContext(Store);
const frames = {
  1: 2,
  2: 19,
  3: 21,
  4: 23,
  6: 25,
  7: 27,
  8: 29,
  38: 2,
  39: 19,
  40: 23,
  41: 21,
};
const idx = (p) => ids.indexOf(p?.id);
const path = (p) => "#product/" + p.id;
const group = (a, n) =>
  Array.from({ length: Math.floor(a.length / n) }, (_, i) =>
    a.slice(i * n, i * n + n),
  );
const home = copy[0],
  crunch = copy[11];
function BrandSymbol({ mc }) {
  return mc ? (
    <svg aria-hidden="true" viewBox="0 0 64 50">
      <path d="M1 36C10 27 12 16 9 1Q21 0 32 17Q46 8 63 14Q53 30 55 49Q40 49 30 31Q17 42 1 36Z" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      {[0, 90, 180, 270].map((angle) => (
        <path
          key={angle}
          transform={"rotate(" + angle + " 16 16)"}
          d="M1 1C12 1 15 4 15 15C4 15 1 12 1 1Z"
        />
      ))}
    </svg>
  );
}
function ScrollMarker({ mc }) {
  return (
    <div className="scrollRail" aria-hidden="true">
      <div className="scrollGrip">
        <BrandSymbol mc={mc} />
      </div>
    </div>
  );
}
function ResponsiveText({ desktop, mobile }) {
  return (
    <>
      <span className="wideText">{desktop}</span>
      <span className="narrowText">{mobile}</span>
    </>
  );
}
function Mark() {
  const { mc, brand } = useShop();
  return mc ? (
    <img className="mark" src={pic(56)} alt={brand} />
  ) : (
    <span
      className="mark"
      role="img"
      aria-label={brand}
      style={{ mask: 'url("' + logo + '") center / contain no-repeat' }}
    />
  );
}
function Link({ to, children, pill = false }) {
  return (
    <a href={to} className={pill ? "pill" : "arrow"}>
      {children}
      <ArrowRight size={20} />
    </a>
  );
}
function Hero({ frame = 0, to, label }) {
  const { mc, url } = useShop(),
    [image, mobile] = {
      0: [0, 13],
      5: [16, 21],
      7: [22, 27],
      9: [28, 36],
      11: [37, 43],
      14: [44, 45],
      17: [46, 47],
      31: [54, 55],
    }[frame];
  let [title, desc] = frame
    ? copy[frame][1]
    : [settings.headline || home[0][6], settings.tagline || home[0][7]];
  if (mc && frame === 9) desc = crunch[1][1];
  let custom = !frame && settings.hero;
  return (
    <section className={"hero f" + frame}>
      <picture>
        <source
          media="(max-width:760px)"
          srcSet={custom || pic(mc && frame !== 11 ? 43 : mobile)}
        />
        <img
          aria-hidden="false"
          alt=""
          src={custom || pic(mc && frame !== 11 ? 37 : image)}
          fetchPriority="high"
        />
      </picture>
      <div className="heroText">
        <h1>{title}</h1>
        <p>{desc}</p>
        <Link pill={frame !== 5 && frame !== 7} to={to}>
          {frame === 5 || frame === 7
            ? copy[frame][1][2].replace("↓", "")
            : label}
        </Link>
        {!frame && <Link to={url("for-business")}>For business</Link>}
      </div>
    </section>
  );
}
function Buy({ p, detail = false, fixed = false }) {
  const { add } = useShop(),
    [size, set] = useState(p.sizes[0]),
    [added, show] = useState(false);
  return (
    <div className="buy">
      {detail && <b>{p.sizes.length > 1 ? "Choose a size" : "Pack size"}</b>}
      {!fixed && (
        <div className="choices">
          {p.sizes.map((s) => (
            <button key={s} aria-pressed={s === size} onClick={() => set(s)}>
              {s.replace(" pouch", "")}
              {detail && (
                <small>
                  {s === "500 g"
                    ? "For a family meal"
                    : s === "1 kg"
                      ? "For a few dinners"
                      : s === "5 kg"
                        ? "For busy kitchens"
                        : ""}
                </small>
              )}
            </button>
          ))}
        </div>
      )}
      <button
        className="pill"
        data-added={added}
        aria-live="polite"
        disabled={p.available === false}
        onClick={() => {
          add(p, size);
          show(true);
          setTimeout(() => show(false), 1500);
        }}
      >
        {p.available === false
          ? "Out of stock"
          : added
            ? "Added ✓"
            : "Add to enquiry"}
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
function Card({ p, pouchLayout }) {
  const n = idx(p),
    alt = {
      1: 5,
      2: 48,
      3: 49,
      4: 50,
      6: 51,
      7: 52,
      8: 53,
      38: 17,
      39: 18,
      40: 20,
      41: 19,
    }[n];
  const desc = p.mc
    ? crunch[3][3 + (n - 38) * 2]
    : home[n < 6 ? 2 : 4][n < 6 ? 5 + (n - 1) * 6 : 4 + (n - 6) * 4];
  return (
    <article className={pouchLayout ? "pouch" : "pack"}>
      <a href={path(p)}>
        <div className="shot">
          <img loading="lazy" src={photo(p.image)} alt={p.name} />
          {(alt || p.alternate) && (
            <img
              loading="lazy"
              src={
                p.alternate?.startsWith("/api/") || !alt
                  ? photo(p.alternate)
                  : pic(alt)
              }
              alt=""
            />
          )}
        </div>
        <h3>{p.name}</h3>
        <p>
          {p.image === p.id && desc ? (
            n >= 1 && n <= 4 ? (
              <ResponsiveText
                desktop={desc}
                mobile={
                  (n === 3 ? "Everybody knows it" : desc.split(". ")[0]) +
                  "\n" +
                  desc.split(". ")[1]
                }
              />
            ) : (
              desc
            )
          ) : (
            p.description
          )}
        </p>
        {!p.mc && (
          <span className="price">
            {pouchLayout && p.sizes[0].replace(" pouch", "") + "   "}{" "}
            {p.price ? "₹" + p.price : "[₹ price]"}
          </span>
        )}
      </a>
      <Buy p={p} fixed={pouchLayout && p.sizes.length === 1} />
    </article>
  );
}
function Shelf({ list, title, more, link, id }) {
  if (!list.length) return null;
  const pouchLayout = list.every((p) => p.category === "Seasonings");
  return (
    <section className={"pad shelf " + (pouchLayout ? "spices" : "")} id={id}>
      <div className="heading">
        <h2>
          {title === home[2][0] || title === home[4][0] ? (
            <ResponsiveText
              desktop={title}
              mobile={
                title === home[2][0]
                  ? "Pick a shape.\nDinner follows."
                  : "The last pinch\nmakes the plate."
              }
            />
          ) : (
            title
          )}{" "}
          <sup>({list.length})</sup>
        </h2>
        {more && <Link to={link}>{more}</Link>}
      </div>
      {id === "shapes" && <p>{crunch[3][1]}</p>}
      <div
        className={"gridShop " + (list[0].mc ? "range" : "")}
        style={{ "--cols": Math.min(list.length, list[0].mc ? 3 : 4) }}
      >
        {list.map((p) => (
          <Card key={p.id} p={p} pouchLayout={pouchLayout} />
        ))}
      </div>
      {list.every((p) => !p.mc && p.category === "Pasta") && (
        <div className="delivery">
          <span>No payment on this website</span>
          <span>We reply within [time]</span>
          <a href="#how-to-order">Prices are MRP, with all taxes</a>
        </div>
      )}
    </section>
  );
}
function Facts({ data, image, dark = false }) {
  let panel = (
    <div className="panel">
      <h2>
        {image === 5 && data === home[3] ? (
          <ResponsiveText
            desktop={data[0]}
            mobile={"We put a window\nin it, so you can\njudge for yourself."}
          />
        ) : (
          data[0]
        )}
      </h2>
      {group(data.slice(1), 2).map(([k, v]) => (
        <div className="fact" key={k}>
          <b>{k}</b>
          <span>
            {data === home[3] ? (
              <ResponsiveText
                desktop={v}
                mobile={
                  k === "A clear window"
                    ? "See it before you buy"
                    : k === "Timed on the front"
                      ? "8 to 11 minutes"
                      : v
                }
              />
            ) : (
              v
            )}
          </span>
        </div>
      ))}
    </div>
  );
  return image ? (
    <section className={"split " + (dark ? "dark" : "tan")}>
      <img loading="lazy" alt="" src={pic(image)} />
      {panel}
    </section>
  ) : (
    panel
  );
}
function Form({ bag = false, distributor = false }) {
  const { items, clear, url, brand } = useShop(),
    [error, set] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (error === "Sending…") return;
    set("Sending…");
    try {
      await capture({
        ...Object.fromEntries(new FormData(e.currentTarget)),
        type: bag ? "bag" : distributor ? "wholesale" : "contact",
        Products: brand,
        items: bag
          ? items.map(({ p, size, q }) => ({
              productId: p.id,
              size,
              quantity: q,
            }))
          : undefined,
        product: bag
          ? items
              .map(
                ({ p, size, q }) =>
                  p.brand + " " + p.name + " " + size + " × " + q,
              )
              .join(", ")
          : "",
      });
      if (bag) clear();
      location.hash = url("thank-you");
    } catch (e) {
      set(
        e.message.includes("JSON")
          ? "Unable to send. Please try again later."
          : e.message,
      );
    }
  }
  return (
    <form onSubmit={submit}>
      <input
        required
        name="Full name"
        placeholder="Your name"
        maxLength="100"
      />
      <input
        required
        name="Phone"
        type="tel"
        pattern="[+0-9 ]{7,24}"
        placeholder="Mobile number"
      />
      {(bag || distributor) && (
        <input name="City" required placeholder="City or PIN code" />
      )}
      {distributor && (
        <>
          <input required name="Business name" placeholder="Business name" />
          <input name="Business type" type="hidden" value="Distributor" />
          <input
            type="email"
            required
            name="Email"
            placeholder="Email address"
          />
        </>
      )}
      <textarea
        name="Message"
        required={!bag}
        maxLength="2500"
        placeholder={
          bag
            ? "Anything else? (optional)"
            : distributor
              ? "What do you supply?"
              : home[5][4]
        }
      />
      <button className="pill" disabled={error === "Sending…"}>
        {bag
          ? "Send enquiry"
          : distributor
            ? "Apply to distribute"
            : "Ask for a price"}{" "}
        <ArrowRight />
      </button>
      <p role="status">{error}</p>
      {endpoints.whatsapp && (
        <Link to={endpoints.whatsapp}>Chat on WhatsApp</Link>
      )}
    </form>
  );
}
function Trade() {
  const { mc } = useShop();
  return (
    <section id="trade" className="split tan">
      <img
        srcSet={mc ? undefined : pic(14) + " 390w, " + pic(9) + " 1440w"}
        sizes="(max-width:760px) 390px, 100vw"
        src={pic(mc ? 28 : 9)}
        alt=""
        loading="lazy"
      />
      <div className="panel">
        <h2>
          {mc ? (
            crunch[6][0]
          ) : (
            <ResponsiveText
              desktop={home[5][0]}
              mobile={"Cooking for\nhundreds? Let’s talk."}
            />
          )}
        </h2>
        <p>
          {mc
            ? "Tell us the shape and amount. We will send you a price."
            : home[5][1]}
        </p>
        <Form />
        {!endpoints.whatsapp && !mc && <small>{home[5][5]}</small>}
      </div>
    </section>
  );
}
function Local() {
  const [shops, set] = useState([]),
    [status, say] = useState(""),
    { url } = useShop();
  return (
    <section id="stores">
      <div className="panel">
        <h2>{home[7][0]}</h2>
        <div className="rows">
          <details>
            <summary>
              [Shop name]<span>[Area]</span>
            </summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                set([]);
                say("Searching…");
                try {
                  const r = await request(
                    "stockists?pin=" + e.target.pin.value,
                  );
                  set(r);
                  say(r.length ? "" : "No shops listed for this PIN.");
                } catch {
                  say("Search unavailable.");
                }
              }}
            >
              <input
                name="pin"
                placeholder="Enter PIN code"
                inputMode="numeric"
                required
                pattern="[0-9]{6}"
              />
              <button className="pill">
                Find shops <ArrowRight />
              </button>
            </form>
            <p role="status">{status}</p>
            {shops.map((s) => (
              <p key={s.id}>
                {s.name} · {s.address} · {s.phone}
              </p>
            ))}
          </details>
          <button
            type="button"
            className="shopSearch"
            onClick={(e) => {
              const details = e.currentTarget.previousElementSibling;
              details.open = true;
              details.querySelector("input").focus();
            }}
          >
            [Shop name]<span>[Area]</span>
          </button>
          <Link to={url("distributor")}>
            Own a shop? Stock{" "}
            {url("home") === "#home" ? "La Molina" : "Miss Crunch"}
          </Link>
        </div>
      </div>
      <div className="panel" id="questions">
        <h2>{home[8][0]}</h2>
        <div className="rows">
          {group(home[8].slice(1), 2).map(([q], i) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>
                {
                  [
                    "Choose a smaller pack to try a shape, or a larger one for busy kitchens.",
                    "Add packs to your enquiry and send your contact details. We will confirm the total.",
                    "Keep the packaging and contact us with a photo.",
                    "Reseal after opening and store in a cool, dry place.",
                  ][i]
                }
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
function Recipes() {
  const { mc, add, products, url } = useShop();
  return (
    <section className="pad" id="cooking">
      <h2>{home[6][0]}</h2>
      <div className="recipes">
        {[0, 1].map((i) => {
          let pair = (mc ? [39 + i * 2] : [2 + i, 6 + i])
            .map((n) => products.find((p) => idx(p) === n))
            .filter((p) => p && p.available !== false);
          return (
            <article key={i}>
              <img loading="lazy" src={pic(10 + i)} alt="" />
              <h3>{home[6][1 + i * 3]}</h3>
              <p>{home[6][2 + i * 3]}</p>
              {pair.length > 0 && (
                <button
                  className="arrow"
                  onClick={() => {
                    pair.forEach((p) => add(p, p.sizes[0]));
                    location.hash = url("enquiry");
                  }}
                >
                  Add {pair.map((p) => p.name).join(" and ")} <ArrowRight />
                </button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
function Home() {
  const { pasta, spice, mc, url } = useShop(),
    sp = pasta.find((p) => idx(p) === 3);
  return mc ? (
    <>
      <Hero frame={11} to={url("trade")} label="Ask for a price" />
      <div className="stripe" />
      <Shelf title={crunch[3][0]} list={pasta} id="shapes" />
      <div id="sizes" />
      <Facts
        image={42}
        data={[
          crunch[4][0],
          ...group(crunch[4].slice(1), 3).flatMap(([k, v, d]) => [
            k,
            v + ". " + d,
          ]),
        ]}
      />
      <Facts data={crunch[5]} />
      <Trade />
      <Recipes />
      <Local />
    </>
  ) : (
    <>
      <Hero to="#pasta" label="See our pasta" />
      <section className="statement">
        <h2>{home[1][0]}</h2>
      </section>
      <Shelf
        title={home[2][0]}
        list={pasta}
        more="See all pasta"
        link="#pasta"
      />
      <Facts image={5} data={home[3]} dark />
      <div className="finish">
        {" "}
        <Shelf
          list={spice}
          title={home[4][0]}
          more="See all seasonings"
          link="#seasonings"
        />
        {sp && (
          <section className="tonight">
            <picture>
              <source media="(max-width:760px)" srcSet={pic(15)} />
              <img
                loading="lazy"
                src={pic(12)}
                alt="Spaghetti with tomato and basil"
              />
            </picture>
            <article>
              <a href={path(sp)}>
                <img src={photo(sp.image)} alt="" loading="lazy" />
                <div>
                  <h3>
                    {sp.name}
                    <span>, 500 g</span>
                  </h3>
                  <p>{home[10][1]}</p>
                  <small>500 g</small>
                  <span>{sp.price ? "₹" + sp.price : "[₹ price]"}</span>
                </div>
              </a>
              <Buy p={sp} fixed />
            </article>
          </section>
        )}
      </div>{" "}
      <Trade />
      <Recipes />
      <Local />
    </>
  );
}
function Detail({ p }) {
  const [selected, select] = useState(0);
  // Temporary previews until each product has its own set of photos.
  const images = Array(4).fill(photo(p.image));
  const { url, products } = useShop(),
    n = idx(p),
    f = copy[frames[n]],
    info = f?.[1] || [],
    facts = group(info.slice(info.indexOf("Good to know") + 1), 2).filter(
      ([, v]) => !v.includes("["),
    );
  return (
    <>
      <section className="detail">
        <div className="productInfo">
          <div>
            <a href={url(p.category.toLowerCase())}>{p.category}</a> / {p.name}
            <h1>{p.name}</h1>
            <p>{p.description || info[2]}</p>
            <Buy detail p={p} />
          </div>
          <div
            className="galleryThumbs"
            role="group"
            aria-label="Product images"
          >
            {images.map((src, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Show ${p.name} image ${index + 1} of ${images.length}`}
                aria-pressed={index === selected}
                onClick={() => select(index)}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
          <div>
            <p>
              Nothing to pay now. We’ll confirm the price and delivery cost.
            </p>
            <Link to={url("for-business")}>Buying for a kitchen or shop?</Link>
          </div>
        </div>
        <figure className="productGallery">
          <img
            key={selected}
            className="galleryMain"
            src={images[selected]}
            alt={p.name}
            fetchPriority="high"
          />
        </figure>
        <Facts
          data={[
            "Good to know",
            ...facts.flatMap(([k, v]) => [
              k,
              k === "Sizes" ? p.sizes.join(" and ") : v,
            ]),
          ]}
        />
      </section>
      {f && (
        <Facts
          image={
            {
              1: 5,
              2: 48,
              3: 49,
              4: 50,
              6: 51,
              7: 52,
              8: 53,
              38: 5,
              39: 48,
              40: 50,
              41: 49,
            }[n]
          }
          data={f[2]}
          dark
        />
      )}
      <Shelf
        title="While you’re here."
        list={products.filter((x) => x !== p).slice(0, 4)}
      />
    </>
  );
}
function Tiles({ data, start, links, skip = 1 }) {
  return (
    <section className="pad">
      <h2>{data[0]}</h2>
      {skip === 2 && <p>{data[1]}</p>}
      <div className="gridShop" style={{ "--cols": links.length }}>
        {group(data.slice(skip), 3).map(([k, d, l], i) => (
          <article key={k}>
            <img loading="lazy" src={pic(start + i)} alt="" />
            <h3>{k}</h3>
            <p>{d}</p>
            <Link to={links[i]}>{l.replace("→", "")}</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
function Collection({ herbs }) {
  const { pasta, spice } = useShop(),
    f = herbs ? 7 : 5,
    t = copy[f];
  return (
    <>
      <Hero
        frame={f}
        to={herbs ? "#all-seasonings" : "#all-pasta"}
        label={t[2][0]}
      />
      <Shelf
        id={herbs ? "all-seasonings" : "all-pasta"}
        list={herbs ? spice : pasta}
        title={t[2][0]}
      />
      <Tiles
        data={t[3]}
        skip={herbs ? 1 : 2}
        start={herbs ? 23 : 17}
        links={(herbs ? [6, 7, 8, 8] : [1, 2, 3, 4]).map(
          (i) =>
            catalog.find((p) => idx(p) === i)?.href ||
            (herbs ? "#all-seasonings" : "#all-pasta"),
        )}
      />
      {!herbs && (
        <Facts
          image={33}
          data={[
            "500 g or 1 kg?",
            "500 g",
            "About 5 plates for a family dinner.",
            "1 kg",
            "About 10 plates for a bigger table.",
          ]}
        />
      )}
      <Shelf
        list={herbs ? pasta : spice}
        title={t[herbs ? 4 : 5][0]}
        more={herbs ? "See all pasta" : "See all seasonings"}
        link={herbs ? "#pasta" : "#seasonings"}
      />
      <Trade />
    </>
  );
}
function Steps({ data }) {
  return (
    <section className="pad tan">
      <h2>{data[0]}</h2>
      <div className="gridShop" style={{ "--cols": 4 }}>
        {group(data.slice(1), 3).map(([n, k, d]) => (
          <article key={n}>
            <i>0{n}</i>
            <h3>{k}</h3>
            <p>
              {d.includes("[")
                ? k === "Order"
                  ? "We confirm delivery with you."
                  : "We confirm the details with you."
                : d}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
function Business() {
  const { url, mc } = useShop(),
    [price, set] = useState("");
  return (
    <>
      <Hero frame={9} to={url("trade")} label="Ask for a price" />
      <Tiles
        data={copy[9][2]}
        start={29}
        links={["trade", "trade", "trade", "distributor"].map(url)}
      />
      {!mc && (
        <Tiles
          start={33}
          data={[
            "Products and sizes",
            ...group(copy[9][3].slice(1), 4).flatMap(([k, v, d, l]) => [
              k,
              v + " · " + d,
              l,
            ]),
          ]}
          links={["#pasta", "#seasonings", "#miss-crunch"]}
        />
      )}
      <section className="panel">
        <h2>What one plate costs</h2>
        <input
          type="number"
          min="0"
          placeholder="₹ per kg of dry pasta"
          value={price}
          onChange={(e) => set(e.target.value)}
        />
        <h3>
          {price && price >= 0
            ? "₹" + (price / 10).toFixed(2) + " per plate"
            : "10 plates per kg"}{" "}
          at 100 g each
        </h3>
      </section>
      <Steps data={copy[9][5]} />
      <Trade />
      <section className="panel" id="distributor">
        <h2>Become a distributor</h2>
        <Form distributor />
      </section>
    </>
  );
}
function Bag() {
  const { items, url, change, mc } = useShop();
  return (
    <section className="split">
      <div className="panel">
        <h2>Your enquiry</h2>
        <p>
          {items.length
            ? copy[13][1][1]
            : "Your list is empty. Choose a pack to get started."}
        </p>
        {items.map(({ p, size, q, key }) => (
          <div className="line" key={key}>
            <a href={path(p)}>
              <img src={photo(p.image)} alt={p.name} />
            </a>
            <div>
              {p.brand} · {p.name}
              <br />
              {size}
              <br />
              <button onClick={() => change(key, 0)}>Remove</button>
            </div>
            <div className="flex items-center">
              <button onClick={() => change(key, q - 1)}>−</button>
              {q}
              <button onClick={() => change(key, q + 1)}>+</button>
            </div>
          </div>
        ))}
        <Link to={url("pasta")}>Add pasta</Link>
        {!mc && <Link to="#seasonings">Add seasonings</Link>}
      </div>
      <div className="panel tan">
        {!!items.length && (
          <>
            <h2>Where can we reach you?</h2>
            <Form bag />
          </>
        )}
        <Link to={url("for-business")}>Ask for a business price</Link>
      </div>
    </section>
  );
}
function Page({ route, p }) {
  const { url, mc } = useShop();
  if (p) return <Detail p={p} />;
  switch (route) {
    case "home":
    case "sizes":
    case "shapes":
    case "cooking":
    case "stores":
    case "questions":
    case "about":
      return <Home />;
    case "all-pasta":
    case "pasta":
      return mc ? <Home /> : <Collection />;
    case "all-seasonings":
    case "seasonings":
      return <Collection herbs />;
    case "business":
    case "for-business":
    case "trade":
    case "distributor":
      return <Business />;
    case "enquiry":
    case "bag":
      return <Bag />;
    case "thank-you":
      return (
        <>
          <Hero frame={14} to={url("home")} label="Back home" />
          <Facts
            data={copy[14][2].map((s) =>
              s.includes("[")
                ? "We confirm the price and delivery details."
                : s,
            )}
          />
        </>
      );
    case "how-to-order":
      return (
        <>
          <Hero frame={17} to={url("pasta")} label="Choose packs" />
          <Steps
            data={copy[17][2].map((s) =>
              mc ? s.replace("pasta and seasonings", "pasta") : s,
            )}
          />
          <Local />
        </>
      );
    default:
      return <Hero frame={31} to={url("home")} label="Back home" />;
  }
}
function Navigation({ route }) {
  const { mc, brand, count, url } = useShop(),
    [open, set] = useState(false);
  const links = (
    <>
      {(mc
        ? ["Pasta", "Pack sizes", "Cooking", "For business"]
        : ["Pasta", "Seasonings", "Cooking", "For business"]
      ).map((s) => (
        <a
          key={s}
          href={url(
            s === "Pack sizes" ? "sizes" : s.toLowerCase().replace(" ", "-"),
          )}
        >
          {s}
        </a>
      ))}
    </>
  );
  return (
    <>
      <header
        onClick={(e) => {
          if (e.target.closest("a")) set(false);
        }}
      >
        <a href={url("home")}>
          <Mark />
        </a>
        <nav className={open ? "open" : ""}>
          <a className="switch" href={mc ? "#home" : "#miss-crunch"}>
            {mc ? "La Molina" : "Miss Crunch"}
            <BrandSymbol mc={!mc} />
          </a>
          {links}
          <a href={url("stores")}>Where to buy</a>
        </nav>
        <a className="where" href={url("stores")}>
          Where to buy
        </a>
        <a className="enq" href={url("enquiry")}>
          Enquiry (<span key={count}>{count}</span>)
        </a>
        <button
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <main>
        <Page
          route={route}
          p={catalog.find((p) => route === "product/" + p.id)}
        />
      </main>
      {mc && <div className="stripe" />}
      <footer>
        <div className="contacts">
          <div>
            {settings.whatsapp ? "+" + settings.whatsapp : "[Phone number]"}
            <br />
            [Email address]
          </div>
          <div className="footLinks">
            <a href={url("pasta")}>Pasta</a>
            <a href={url(mc ? "sizes" : "seasonings")}>
              {mc ? "Pack sizes" : "Seasonings"}
            </a>
            <a href={url("for-business")}>For business</a>
            <a href={url("how-to-order")}>How to order</a>
            <a href={url("stores")}>Where to buy</a>
            <a href={url("questions")}>Questions</a>
          </div>
        </div>
        <a href={url("home")}>
          <Mark />
        </a>
        <div className="legal">
          <span>© 2027 {brand} Foods</span>
          <span>FSSAI licence [number]</span>
          <span>[Office address]</span>
          {settings.admin && <a href="#admin">Admin</a>}
        </div>
      </footer>
    </>
  );
}
export default function App() {
  const [hash, set] = useState(location.hash),
    [bag, save] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("packList")) || {};
      } catch {
        return {};
      }
    });
  const raw = hash.slice(1),
    mc =
      raw === "miss-crunch" ||
      raw.startsWith("miss-crunch/") ||
      raw.startsWith("product/mc-") ||
      catalog.some((p) => p.mc && p.href === hash);
  const brand = mc ? "Miss Crunch" : "La Molina",
    route = raw.replace(/^miss-crunch\/?|^la-molina$/, "") || "home";
  const url = (r) =>
    mc
      ? r === "home"
        ? "#miss-crunch"
        : "#miss-crunch/" + (r === "pasta" ? "shapes" : r)
      : "#" + r;
  const products = catalog
    .filter((p) => p.mc === mc)
    .sort((a, b) => idx(a) - idx(b));
  const items = Object.entries(bag)
    .map(([key, v]) => ({ ...v, key, p: catalog.find((p) => p.id === v.id) }))
    .filter((x) => x.p?.sizes.includes(x.size) && x.p.available !== false);
  useLayoutEffect(() => {
    try {
      localStorage.setItem("packList", JSON.stringify(bag));
    } catch {
      /* private browsing */
    }
  }, [bag]);
  useLayoutEffect(() => {
    const update = () => {
      smooth?.stop();
      set(location.hash);
    };
    window.addEventListener("hashchange", update);
    document.title =
      brand +
      " · " +
      (catalog.find((p) => p.href === hash)?.name ||
        route.replaceAll("-", " "));
    // Clear the previous route before Lenis samples the native scroll position.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const smooth =
      route !== "admin" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
        ? new Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 0.78 })
        : null;
    function jump(y) {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      smooth?.scrollTo(y, { immediate: true, force: true });
    }
    const rail = document.querySelector(".scrollRail");
    const disconnect = rail && connectMarker(rail, jump);
    let frame;
    function reset() {
      cancelAnimationFrame(frame);
      const target = document.getElementById(route);
      function place() {
        smooth?.resize();
        const y = target
          ? target.getBoundingClientRect().top +
            scrollY -
            (document.querySelector(".shop header")?.offsetHeight || 0)
          : 0;
        jump(Math.max(0, y));
      }
      place();
      // History traversal and mobile scroll anchoring may run after layout.
      frame = requestAnimationFrame(place);
    }
    reset();
    const header = document.querySelector(".shop header");
    let anchor = scrollY;
    function followScroll() {
      if (!header) return;
      const y = Math.max(
        0,
        Math.min(scrollY, document.documentElement.scrollHeight - innerHeight),
      );
      const delta = y - anchor;
      if (
        y <= header.offsetHeight ||
        header.querySelector(".open,:focus-visible")
      ) {
        header.classList.remove("away");
      } else if (delta >= 14 || delta <= -6) {
        header.classList.toggle("away", delta > 0);
      } else return;
      anchor = y;
    }
    window.addEventListener("scroll", followScroll, { passive: true });
    const same = (e) => {
      if (
        e.defaultPrevented ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      const href = e.target.closest("a")?.getAttribute("href");
      if (!href?.startsWith("#")) return;
      e.preventDefault();
      if (href === hash) reset();
      else {
        history.pushState(null, "", href);
        update();
      }
    };
    document.addEventListener("click", same);
    return () => {
      window.removeEventListener("scroll", followScroll);
      cancelAnimationFrame(frame);
      disconnect?.();
      smooth?.destroy();
      window.removeEventListener("hashchange", update);
      document.removeEventListener("click", same);
    };
  }, [hash, route, brand]);
  if (route === "admin")
    return (
      <Suspense fallback="Loading…">
        <Admin refreshStore={refreshStore} />
      </Suspense>
    );
  function add(p, size) {
    const key = p.id + ":" + size;
    save((b) => ({ ...b, [key]: { id: p.id, size, q: (b[key]?.q || 0) + 1 } }));
  }
  function change(key, q) {
    save((b) => {
      let next = { ...b };
      if (q) next[key] = { ...b[key], q };
      else delete next[key];
      return next;
    });
  }
  return (
    <Store.Provider
      value={{
        mc,
        brand,
        url,
        products,
        pasta: products.filter((p) => p.category === "Pasta"),
        spice: products.filter((p) => p.category === "Seasonings"),
        items,
        add,
        change,
        count: items.reduce((s, x) => s + x.q, 0),
        clear: () => save({}),
      }}
    >
      {!mc && route === "home" && <HomeLoader />}
      <div className={"shop " + (mc ? "mc" : "")}>
        {settings.announcement && <center>{settings.announcement}</center>}
        <ScrollMarker mc={mc} />
        <Navigation key={hash} route={route} />
      </div>
    </Store.Provider>
  );
}
