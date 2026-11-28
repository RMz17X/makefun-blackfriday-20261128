// DealSieve views: the board table and one deal's detail page.
// Every row shows what a shopper needs to act: product, store, sale price,
// usual price, discount, the verdict, the store link and when it was checked.
import { deals, discountPct, savedUsd, META } from "./data.js";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export function fmt(n) {
  return usd.format(n);
}

function verdictClass(v) {
  return v === "TRUE DEAL" ? "v-true" : v === "SOLID DEAL" ? "v-solid" : "v-modest";
}

export function boardView(state) {
  const rows = filterSort(state);
  const cats = [...new Set(deals.map((d) => d.category))].sort();
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  const totalSaved = deals.reduce((s, d) => s + savedUsd(d), 0);
  const trueCount = deals.filter((d) => d.verdict === "TRUE DEAL").length;
  return `
  <section class="lede">
    <div>
      <h1>${deals.length} checked Black Friday deals. ${trueCount} are true deals.</h1>
      <p>Every price was read from the store's own Black Friday listing or a named roundup that quotes it, and checked ${META.checkedLabel}. A deal earns TRUE DEAL only on a deep cut or an all-time low — the rest get an honest label instead.</p>
    </div>
    <div class="facts">
      <div class="fact"><span>Deals checked</span><b>${deals.length}</b></div>
      <div class="fact"><span>True deals</span><b>${trueCount}</b></div>
      <div class="fact"><span>Total savings listed</span><b>${fmt(totalSaved)}</b></div>
      <div class="fact"><span>Stores</span><b>${stores.length}</b></div>
    </div>
  </section>
  <div class="controls">
    <div class="field"><label for="q">Search</label><input id="q" type="search" placeholder="Product, store or category" value="${esc(state.q)}"></div>
    <div class="field"><label for="cat">Category</label><select id="cat">
      <option value="all">All categories</option>
      ${cats.map((c) => `<option value="${esc(c)}"${state.category === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
    </select></div>
    <div class="field"><label for="store">Store</label><select id="store">
      <option value="all">All stores</option>
      ${stores.map((s) => `<option value="${esc(s)}"${state.store === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
    </select></div>
    <div class="field"><label for="verdict">Verdict</label><select id="verdict">
      <option value="all">Any verdict</option>
      ${["TRUE DEAL", "SOLID DEAL", "MODEST"].map((v) => `<option value="${v}"${state.verdict === v ? " selected" : ""}>${v}</option>`).join("")}
    </select></div>
    <div class="field"><label for="sort">Sort by</label><select id="sort">
      <option value="discount"${state.sort === "discount" ? " selected" : ""}>Biggest discount</option>
      <option value="saved"${state.sort === "saved" ? " selected" : ""}>Most dollars saved</option>
      <option value="price"${state.sort === "price" ? " selected" : ""}>Lowest price</option>
      <option value="name"${state.sort === "name" ? " selected" : ""}>Name A–Z</option>
    </select></div>
    <span class="count">${rows.length} deal${rows.length === 1 ? "" : "s"} shown</span>
  </div>
  ${rows.length === 0 ? `<div class="panel empty"><h2>No deal matches that filter</h2><p>Clear the search or pick another category to see the board again.</p></div>` : `
  <div class="panel"><div class="table-wrap"><table>
    <caption>Black Friday 2026 deals, checked ${META.checkedLabel}. Select a row for the full check.</caption>
    <thead><tr><th>Deal</th><th>Store</th><th>Sale</th><th>Usual</th><th>Off</th><th>You save</th><th>Verdict</th><th></th></tr></thead>
    <tbody>
    ${rows.map((d) => `
      <tr data-id="${d.id}" tabindex="0">
        <td><div class="name"><b>${esc(d.title)}</b><span class="sub">${esc(d.category)} · checked 28 Nov 22:30 WIB</span></div></td>
        <td>${esc(d.store)}</td>
        <td class="num"><b>${fmt(d.price)}</b></td>
        <td class="num strike">${fmt(d.was)}</td>
        <td class="num pct">−${discountPct(d)}%</td>
        <td class="num">${fmt(savedUsd(d))}</td>
        <td><span class="badge ${verdictClass(d.verdict)}">${d.verdict}</span></td>
        <td><a class="button" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)}</a></td>
      </tr>`).join("")}
    </tbody>
  </table></div></div>`}
  <section class="panel how">
    <h2>How a deal earns its verdict</h2>
    <p><b>TRUE DEAL</b> — a cut of 40% or more, or $200+ saved at 25% or more, or an all-time low. <b>SOLID DEAL</b> — a real cut worth buying if you need the thing. <b>MODEST</b> — a small cut on a new or rarely discounted product; buy it only if you were buying it anyway. Prices are the store's own Black Friday prices as read on 28 Nov 2026; they can change through Cyber Monday, 30 Nov.</p>
  </section>`;
}

export function detailView(id) {
  const d = deals.find((x) => x.id === id);
  if (!d) return `<div class="panel empty"><h2>Deal not found</h2><p><a href="#/">Back to the board</a></p></div>`;
  const same = deals.filter((x) => x.title === d.title && x.id !== d.id);
  return `
  <div class="crumb"><a href="#/">← All deals</a></div>
  <section class="panel detail">
    <div class="detail-head">
      <div>
        <span class="badge ${verdictClass(d.verdict)}">${d.verdict}</span>
        <h1>${esc(d.title)}</h1>
        <p class="sub">${esc(d.category)} · ${esc(d.store)}</p>
      </div>
      <a class="button primary" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)}</a>
    </div>
    <div class="equation">
      <div><span>Sale price</span><b class="num">${fmt(d.price)}</b></div>
      <div><span>Usual price</span><b class="num strike">${fmt(d.was)}</b></div>
      <div><span>Discount</span><b class="num pct">−${discountPct(d)}%</b></div>
      <div><span>You save</span><b class="num">${fmt(savedUsd(d))}</b></div>
    </div>
    <h2>Why this verdict</h2>
    <p>${esc(d.why)}</p>
    <h2>Checked</h2>
    <p>Price read ${META.checkedLabel} (28 Nov 2026, 15:30 UTC). Source: ${esc(d.source)}. The store link opens the store's own search for this product, so it lands on a real listing even if the exact product page moves.</p>
    ${same.length ? `<h2>Same product, other stores</h2><ul>${same.map((x) => `<li><a href="#/deal/${x.id}">${esc(x.store)} — ${fmt(x.price)}</a> (${x.verdict})</li>`).join("")}</ul>` : ""}
  </section>`;
}

export function filterSort(state) {
  const q = state.q.trim().toLowerCase();
  const list = deals.filter((d) => {
    if (state.category !== "all" && d.category !== state.category) return false;
    if (state.store !== "all" && d.store !== state.store) return false;
    if (state.verdict !== "all" && d.verdict !== state.verdict) return false;
    if (!q) return true;
    return [d.title, d.store, d.category].join(" ").toLowerCase().includes(q);
  });
  const key = state.sort;
  return list.slice().sort((a, b) => {
    if (key === "saved") return savedUsd(b) - savedUsd(a) || a.title.localeCompare(b.title);
    if (key === "price") return a.price - b.price || a.title.localeCompare(b.title);
    if (key === "name") return a.title.localeCompare(b.title);
    return discountPct(b) - discountPct(a) || savedUsd(b) - savedUsd(a);
  });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
