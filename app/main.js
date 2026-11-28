// DealSieve: the board, its filters and its deal pages. Hash routes: #/ for
// the board, #/deal/<id> for one deal. State lives in the hash so a filtered
// view is a link.
import { boardView, detailView } from "./views.js";

const app = document.getElementById("app");
const state = { q: "", category: "all", store: "all", verdict: "all", sort: "discount" };

function render() {
  const hash = location.hash.replace(/^#/, "");
  if (hash.startsWith("/deal/")) {
    app.innerHTML = detailView(hash.slice(6));
    return;
  }
  app.innerHTML = boardView(state);
  const q = document.getElementById("q");
  q.addEventListener("input", () => { state.q = q.value; renderKeepFocus("q"); });
  const bind = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", () => { state[key] = el.value; render(); });
  };
  bind("cat", "category");
  bind("store", "store");
  bind("verdict", "verdict");
  bind("sort", "sort");
  app.querySelectorAll("tbody tr").forEach((tr) => {
    const go = () => { location.hash = `#/deal/${tr.dataset.id}`; };
    tr.addEventListener("click", (e) => { if (e.target.closest("a")) return; go(); });
    tr.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
}

function renderKeepFocus(id) {
  const pos = document.getElementById(id);
  const start = pos ? pos.selectionStart : 0;
  render();
  const el = document.getElementById(id);
  if (el) { el.focus(); el.setSelectionRange(start, start); }
}

window.addEventListener("hashchange", render);
render();
