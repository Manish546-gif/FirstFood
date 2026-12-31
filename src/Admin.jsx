import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  Package,
  ContactRound,
  ClipboardList,
  Store,
  Settings,
  ArrowUpRight,
  Plus,
  Search,
  RefreshCw,
  X,
  Users,
  Download,
} from "lucide-react";
import logo from "./assets/First Foods Full Logo - white.svg";
import { photo } from "./catalog";
import { request } from "./leads";
import "./Admin.css";
const sections = {
  overview: ["Overview", LayoutDashboard],
  products: ["Products", Package],
  leads: ["Lead inbox", ContactRound],
  customers: ["Customers", Users],
  orders: ["Orders", ClipboardList],
  stockists: ["Stockists", Store],
  settings: ["Storefront", Settings],
};
const stages = [
  "New",
  "Contacted",
  "Qualified",
  "Quoted",
  "Won",
  "Lost",
  "Closed",
];
const phases = [
  "Draft",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
const date = (v) =>
  v
    ? new Date(v).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
const due = (x) =>
  x.due && x.due <= today() && !stages.slice(4).includes(x.status);
const money = (value) => "₹" + value.toLocaleString("en-IN");
const groupKey = (x) => x.email || x.phone.replace(/\D/g, "");
function customers(data) {
  const map = new Map();
  for (const lead of data.leads) {
    const key = groupKey(lead);
    if (!map.has(key))
      map.set(key, {
        id: key,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        leads: [],
        orders: [],
      });
    const c = map.get(key);
    c.leads.push(lead);
    if (lead.phone && !c.phone) {
      c.phone = lead.phone;
      c.name = lead.name;
    }
  }
  const keys = new Map(data.leads.map((l) => [l.id, groupKey(l)]));
  for (const order of data.orders)
    map.get(keys.get(order.leadId))?.orders.push(order);
  return [...map.values()];
}
const revenue = (orders) =>
  orders.reduce(
    (sum, o) =>
      sum +
      (o.payment === "Paid" && o.status !== "Cancelled"
        ? o.price * o.quantity
        : 0),
    0,
  );
function exportRows(rows) {
  const fields = [
    "created",
    "name",
    "email",
    "phone",
    "type",
    "status",
    "owner",
    "due",
    "fields",
  ];
  const cell = (v) => {
    const s = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    return (
      '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
    );
  };
  const csv = [
    fields.join(","),
    ...rows.map((r) => fields.map((k) => cell(r[k])).join(",")),
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv" }),
  );
  link.download = "enquiries-" + today() + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
const blank = {
  products: {
    active: true,
    featured: false,
    brand: "La Molina",
    category: "Pasta",
    position: 100,
    sizes: [],
  },
  stockists: { active: true },
  orders: { status: "Draft", payment: "Unpaid", quantity: 1 },
};
function Editor({ section, item, data, close, edit, saved }) {
  const ref = useRef(null);
  const [d, set] = useState({ ...item, sizes: item.sizes?.join(", ") });
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const change = (patch) => set((prev) => ({ ...prev, ...patch }));
  const p = data.products.find((x) => x.id === d.productId);
  function field(k, label, type = "text", required = false, full = false) {
    const props = {
      value: d[k] ?? "",
      required,
      onChange: (e) => change({ [k]: e.target.value }),
    };
    return (
      <label className={full ? "wide" : ""}>
        {label}
        {Array.isArray(type) ? (
          <select {...props}>
            <option value="">Select…</option>
            {type.map((v) => (
              <option key={v.id || v} value={v.id || v}>
                {v.label || v}
              </option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea {...props} rows={3} />
        ) : type === "checkbox" ? (
          <input
            type="checkbox"
            checked={!!d[k]}
            onChange={(e) => change({ [k]: e.target.checked })}
          />
        ) : (
          <input
            type={type}
            min={type === "number" ? 0 : undefined}
            {...props}
          />
        )}
      </label>
    );
  }
  function picture(k, label) {
    return (
      <div className="upload">
        <label>
          {label}
          {d[k] && <img src={photo(d[k])} alt="" />}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files[0];
              if (!f) return;
              if (f.size > 3145728) return warn("Choose a file under 3 MB");
              wait(true);
              warn("");
              try {
                const r = await request("admin/images", "POST", f);
                change({ [k]: r.url });
              } catch (err) {
                warn(err.message);
              } finally {
                wait(false);
              }
            }}
          />
        </label>
        {k !== "image" && d[k] && (
          <button type="button" onClick={() => change({ [k]: "" })}>
            Remove
          </button>
        )}
      </div>
    );
  }
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    warn("");
    try {
      const body = { ...d };
      if (section === "products") {
        if (!d.image) throw Error("Add a product photo");
        body.sizes = d.sizes
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean);
      }
      await request("admin/" + section, item.id ? "PUT" : "POST", body);
      await saved();
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <dialog ref={ref} className="editor" onCancel={close}>
      <form onSubmit={save}>
        <div className="bar">
          <h2>
            {section === "leads" || section === "customers"
              ? d.name
              : section === "settings"
                ? "Storefront"
                : (item.id ? "Edit " : "Add ") + section.slice(0, -1)}
          </h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="editgrid">
          {section === "products" && (
            <>
              {field("name", "Product name", "text", true)}
              {field("brand", "Brand", ["La Molina", "Miss Crunch"], true)}
              {field("category", "Category", ["Pasta", "Seasonings"], true)}
              {field("kind", "Product subtitle", "text", true)}
              {field(
                "sizes",
                "Pack sizes, comma separated",
                "text",
                true,
                true,
              )}
              {field("price", "Price per pack (₹)", "number")}
              {field("stock", "Stock in packs · blank if untracked", "number")}
              {field("position", "Display order", "number")}
              {field("cook", "Cooking time")}
              {field("life", "Shelf life")}
              {field("pack", "Packaging")}
              {picture("image", "Main photo")}
              {picture("alternate", "Hover photo")}
              <small className="wide">
                JPEG, PNG or WebP up to 3 MB. Stock is maintained manually.
              </small>
              {["description", "ingredients", "nutrition", "storage"].map(
                (k) => (
                  <div key={k}>{field(k, k, "textarea")}</div>
                ),
              )}
              {field("featured", "Feature on home", "checkbox")}
              {field("active", "Published · uncheck to archive", "checkbox")}
            </>
          )}
          {section === "leads" && (
            <>
              <div className="wide record">
                <b>
                  {d.type} enquiry · {date(d.created)}
                </b>
                <p>
                  <a href={"tel:" + d.phone}>{d.phone}</a>{" "}
                  {d.email && <a href={"mailto:" + d.email}>{d.email}</a>}
                </p>
                {Object.entries(d.fields).map(([k, v]) => (
                  <div key={k}>
                    <strong>{k} </strong>
                    {v}
                  </div>
                ))}
              </div>
              {field("status", "Stage", stages, true)}
              {field("owner", "Assigned to")}
              {field("due", "Next follow-up", "date")}
              {field("note", "Add internal note", "textarea")}
              <div className="wide">
                <button
                  className="secondary"
                  type="button"
                  onClick={() =>
                    edit("orders", { ...blank.orders, leadId: d.id })
                  }
                >
                  Create order
                </button>
                {d.history.map((h, i) => (
                  <div className="entry" key={i}>
                    {date(h.at)} · {h.status} {h.owner}{" "}
                    {h.due && " · Follow up " + date(h.due)}
                    <p>{h.note}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          {section === "customers" && (
            <div className="wide">
              <p>
                {d.phone} {d.email}
              </p>
              <h3>Enquiries</h3>
              {d.leads.map((l) => (
                <button
                  type="button"
                  className="entry"
                  key={l.id}
                  onClick={() => edit("leads", l)}
                >
                  {date(l.created)} · {l.type} · {l.status} ↗
                </button>
              ))}
              <h3>Orders · {money(revenue(d.orders))} paid</h3>
              {d.orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className="entry"
                  onClick={() => edit("orders", o)}
                >
                  {o.product} · {o.status} ↗
                </button>
              ))}
            </div>
          )}
          {section === "orders" && (
            <>
              {d.id ? (
                <p className="wide">{d.customer}</p>
              ) : (
                field(
                  "leadId",
                  "Customer enquiry",
                  data.leads.map((l) => ({
                    id: l.id,
                    label:
                      l.name +
                      " · " +
                      l.type +
                      " · " +
                      date(l.created) +
                      " · " +
                      l.id.slice(0, 5),
                  })),
                  true,
                  true,
                )
              )}
              <label className="wide">
                Product
                <select
                  required
                  value={d.productId || ""}
                  onChange={(e) => {
                    const prod = data.products.find(
                      (x) => x.id === e.target.value,
                    );
                    change({
                      productId: prod?.id,
                      size: prod?.sizes[0],
                      price: prod?.price,
                    });
                  }}
                >
                  <option value="">Select…</option>
                  {data.products
                    .filter((x) => x.active || x.id === item.productId)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.brand} · {x.name}
                      </option>
                    ))}
                </select>
              </label>
              {field("size", "Size", p?.sizes || [], true)}
              {field("quantity", "Quantity", "number", true)}
              {field("price", "Unit price (₹)", "number", true)}
              <strong>Total {money(d.quantity * d.price || 0)}</strong>
              {field("status", "Fulfilment", phases, true)}
              {field(
                "payment",
                "Payment record",
                ["Unpaid", "Paid", "Refunded"],
                true,
              )}
              {field("tracking", "Tracking reference")}
              {field("note", "Delivery details", "textarea")}
            </>
          )}
          {section === "stockists" && (
            <>
              {field("name", "Store name", "text", true)}
              {field("pin", "PIN code", "text", true)}
              {field("address", "Full address", "textarea", true, true)}
              {field("phone", "Store phone")}
              {field("active", "Listed", "checkbox")}
            </>
          )}
          {section === "settings" && (
            <>
              {field(
                "announcement",
                "Announcement before wholesale link",
                "text",
                false,
                true,
              )}
              {field("headline", "Hero heading", "textarea", false, true)}
              {field("tagline", "Hero tagline", "text", false, true)}
              {picture("hero", "Homepage hero")}
              {field("whatsapp", "WhatsApp with country code · digits only")}
              <small className="wide">
                Leave fields blank to use the original storefront content.
              </small>
            </>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {section !== "customers" && (
          <button className="primary" disabled={busy}>
            {busy ? "Working…" : "Save changes"}
          </button>
        )}
      </form>
    </dialog>
  );
}
function List({ section, rows, edit }) {
  const labels = {
    leads: ["Contact", "Interest", "Stage", "Assigned", "Follow-up"],
    products: ["Product", "Brand", "Pack sizes", "Stock", "Visibility"],
    customers: ["Contact", "Enquiries", "Orders", "Paid total"],
    orders: ["Customer", "Product", "Total", "Payment", "Fulfilment"],
    stockists: ["Store", "PIN", "Address", "Phone", "Status"],
  };
  return (
    <div className="sheet">
      <table>
        <thead>
          <tr>
            {labels[section].map((v) => (
              <th key={v}>{v}</th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => {
            const fields = {
              leads: [
                x.name,
                x.fields?.product || x.fields?.Products || x.type,
                x.status,
                x.owner,
                due(x) ? "Due · " + date(x.due) : date(x.due),
              ],
              products: [
                x.name,
                x.brand,
                x.sizes?.join(" · "),
                x.stock ?? "—",
                x.active ? "Published" : "Archived",
              ],
              customers: [
                x.name,
                x.leads?.length,
                x.orders?.length,
                revenue(x.orders || []),
              ],
              orders: [
                x.customer,
                x.product + " · " + x.size + " × " + x.quantity,
                money(x.price * x.quantity),
                x.payment,
                x.status,
              ],
              stockists: [
                x.name,
                x.pin,
                x.address,
                x.phone,
                x.active ? "Listed" : "Hidden",
              ],
            }[section];
            return (
              <tr key={x.id} onClick={() => edit(section, x)}>
                {fields.map((v, i) => (
                  <td key={i}>
                    {i === 0 ? (
                      <button>
                        <span>
                          {x.image && (
                            <img alt="" src={photo(x.image)} loading="lazy" />
                          )}
                        </span>
                        <span>
                          {v}
                          <small>
                            {x.email ||
                              x.phone ||
                              (x.created ? date(x.created) : x.kind)}
                          </small>
                        </span>
                      </button>
                    ) : i === fields.length - 1 ? (
                      <span
                        className={
                          "tag " + (due(x) || x.active === false ? "warn" : "")
                        }
                      >
                        {v || "—"}
                      </span>
                    ) : (
                      (v ?? "—")
                    )}
                  </td>
                ))}
                <td>
                  <ArrowUpRight size={16} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <div className="empty">No matching records</div>}
    </div>
  );
}
export default function Admin({ refreshStore }) {
  const [data, set] = useState(null),
    [section, select] = useState("overview"),
    [modal, show] = useState(null),
    [search, query] = useState(""),
    [filter, narrow] = useState(""),
    [notice, say] = useState("");
  const edit = (section, item) => show({ section, item });
  async function load() {
    try {
      const r = await request("admin");
      set(r);
      say("");
    } catch (err) {
      say(err.message);
    }
  }
  useEffect(() => {
    request("admin")
      .then(set)
      .catch((err) => say(err.message));
  }, []);
  function go(key) {
    select(key);
    query("");
    narrow("");
    if (key === "settings" && data) edit(key, data.settings);
  }
  const contacts = data ? customers(data) : [];
  const rows = section === "customers" ? contacts : data?.[section] || [];
  const filtered = Array.isArray(rows)
    ? rows.filter(
        (x) =>
          (!filter ||
            (filter === "Due"
              ? due(x)
              : filter === "Archived"
                ? !x.active
                : filter === "Published"
                  ? x.active
                  : x.status === filter)) &&
          JSON.stringify(x).toLowerCase().includes(search.toLowerCase()),
      )
    : [];
  const filters = {
    products: ["Published", "Archived"],
    leads: ["Due", ...stages],
    orders: phases,
  }[section];
  return (
    <div className="office">
      <aside>
        <a href="#home">
          <img src={logo} alt="First Foods" />
        </a>
        <div>
          {Object.entries(sections).map(([key, [label, Icon]]) => (
            <button
              key={key}
              className={section === key ? "selected" : ""}
              onClick={() => go(key)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
        <a href="#home">
          Open storefront <ArrowUpRight size={17} />
        </a>
      </aside>
      <main>
        <div className="bar">
          <div>
            <b>First Foods / Administration</b>
            <h1>{sections[section][0]}</h1>
          </div>
          <button aria-label="Refresh" onClick={load}>
            <RefreshCw size={19} />
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
        {!data ? (
          !notice && "Loading workspace…"
        ) : section === "overview" ? (
          <>
            <div className="stats">
              {[
                [
                  "New enquiries",
                  data.leads.filter((x) => x.status === "New").length,
                  "leads",
                  "New",
                ],
                [
                  "Follow-ups due",
                  data.leads.filter(due).length,
                  "leads",
                  "Due",
                ],
                [
                  "Live products",
                  data.products.filter((x) => x.active).length,
                  "products",
                  "Published",
                ],
                ["Paid orders", money(revenue(data.orders)), "orders", ""],
              ].map(([label, value, key, f]) => (
                <button
                  key={label}
                  onClick={() => {
                    go(key);
                    narrow(f);
                  }}
                >
                  {label}
                  <strong>{value}</strong>
                </button>
              ))}
            </div>
            <div className="bar">
              <h2>Recent enquiries</h2>
              <button onClick={() => go("leads")}>View all →</button>
            </div>
            {data.leads.length ? (
              <List section="leads" rows={data.leads.slice(0, 6)} edit={edit} />
            ) : (
              <div className="empty">
                Product, trade and contact enquiries will appear here.
              </div>
            )}
            <div className="bar">
              <h2>Low stock</h2>
              <button onClick={() => go("products")}>Manage products →</button>
            </div>
            <List
              section="products"
              rows={data.products.filter(
                (x) => x.active && x.stock != null && x.stock <= 10,
              )}
              edit={edit}
            />
          </>
        ) : section === "settings" ? (
          <button
            className="primary"
            onClick={() => edit(section, data.settings)}
          >
            Edit homepage & contact
          </button>
        ) : (
          <>
            <div className="filters">
              <label>
                <Search size={17} />
                <input
                  value={search}
                  placeholder="Search records"
                  onChange={(e) => query(e.target.value)}
                />
              </label>
              {filters && (
                <select value={filter} onChange={(e) => narrow(e.target.value)}>
                  <option value="">All statuses</option>
                  {filters.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              )}
              {section === "leads" && (
                <button
                  className="secondary"
                  onClick={() => exportRows(filtered)}
                >
                  <Download size={16} />
                  Export CSV
                </button>
              )}
              {blank[section] && (
                <button
                  className="primary"
                  onClick={() => edit(section, blank[section])}
                >
                  <Plus size={17} />
                  Add {section.slice(0, -1)}
                </button>
              )}
            </div>
            <List section={section} rows={filtered} edit={edit} />
          </>
        )}
        {modal && (
          <Editor
            key={modal.section + modal.item.id}
            {...modal}
            data={data}
            edit={edit}
            close={() => show(null)}
            saved={async () => {
              show(null);
              await load();
              await refreshStore().catch(() =>
                say("Saved. Reload storefront to refresh."),
              );
            }}
          />
        )}
      </main>
    </div>
  );
}
