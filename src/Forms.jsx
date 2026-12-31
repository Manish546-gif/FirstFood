import { useState } from "react";
import { capture, endpoints } from "./leads";
export default function Form({ type, product = "", size = "" }) {
  const [status, set] = useState("");
  const trade = type === "trade",
    bulk = type === "wholesale";
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    set("Saving…");
    try {
      set(
        await capture({
          type,
          product,
          size,
          ...Object.fromEntries(new FormData(form)),
        }),
      );
      form.reset();
    } catch {
      set("Unable to save. Please retry.");
    }
  }
  function field(name, placeholder, kind = "text", required = true) {
    return (
      <label>
        {name}
        <input
          name={name}
          type={kind}
          placeholder={placeholder}
          required={required}
          pattern={kind === "tel" ? "[+0-9 ]{8,18}" : undefined}
        />
      </label>
    );
  }
  return (
    <form
      onSubmit={submit}
      className={trade ? "trade" : "grid sm:grid-cols-2 gap-5"}
    >
      {trade ? (
        <input
          aria-label="Work email"
          type="email"
          required
          placeholder="Your work email"
          name="email"
        />
      ) : (
        <>
          {field("Full name", "Your name")}
          {bulk && (
            <>
              {field("Business name", "Hotel, restaurant or company")}
              {field("City", "City")}
            </>
          )}
          {field("Phone", "+91", "tel")}
          {field("Email", "name@email.com", "email", bulk)}
          {bulk && (
            <>
              {field("Business type", "Hotel / caterer / distributor / retail")}
              <label className="col-span-full">
                Products
                <select name="products">
                  <option>La Molina Pasta</option>
                  <option>La Molina Seasonings</option>
                  <option>Miss Crunch</option>
                  <option>All products</option>
                </select>
              </label>
              {field("Monthly volume", "e.g. 200 kg", "text", false)}
              {field("Preferred size", "500 g / 1 kg / 5 kg", "text", false)}
            </>
          )}
          <label className="col-span-full">
            Message
            <textarea
              rows="3"
              name="message"
              placeholder="How can we help?"
              required={type === "contact"}
            />
          </label>
        </>
      )}
      <button className="btn" disabled={status === "Saving…"}>
        {trade ? "Send" : type === "contact" ? "Send message" : "Send enquiry"}
      </button>
      <small className="col-span-full" role="status">
        {status ||
          (!endpoints.leads &&
            "Demo only · Use sample details. Saved locally.")}
      </small>
    </form>
  );
}
