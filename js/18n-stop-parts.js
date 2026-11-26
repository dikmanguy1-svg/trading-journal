/*
 * 18n-stop-parts.js — part of the TradeInk app script.
 *
 * Two things that make the journal honest (26.11):
 * 1. A stop on every trade. Adding a trade without a stop (or with the stop on the wrong side)
 *    stops and asks first: "Add a stop" (the main button) or "Save without a stop".
 *    The trade's page marks a missing stop in red, the R column shows a red "No stop",
 *    and the Dashboard compares trades without a stop to trades with one.
 * 2. Partial sales: sell part of a trade (shares, price, date) from its page.
 *    The money math is in js/04 (t.ps, psN, rem, psP, pnl, tPL); here is the screen part.
 * Looks: css/13-ink-paper.css (".ns...", ".ps...").
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// What is wrong with the stop: "" (fine), "none" or "side" (above entry on a long, below on a short).
function nsBad(dir, e, s) {
  if (s == null || !(s > 0)) return "none";
  if (e > 0 && ((dir !== "Short" && s >= e) || (dir === "Short" && s <= e))) return "side";
  return "";
}
const nsMsg = k =>
  k === "side"
    ? "The stop is on the wrong side of the entry. For a long trade it goes below the entry, for a short trade above."
    : "No stop. At what price do you get out if you are wrong? Without a stop there is no risk and no R.";

// The add-trade form: ask before saving without a good stop.
window.addEventListener(
  "submit",
  e => {
    const f = e.target;
    if (f.id !== "tf") return;
    if (f.dataset.ns === "1") {
      delete f.dataset.ns;
      return;
    }
    const v = n => num(f.elements[n] && f.elements[n].value),
      k = nsBad(f.elements.dir && f.elements.dir.value, v("e"), v("s"));
    const old = $("nsw");
    if (old) old.remove();
    if (!k) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const w = document.createElement("div");
    w.id = "nsw";
    w.className = "nsw";
    w.setAttribute("role", "alert");
    w.innerHTML = `<p><b>${k === "side" ? "Check the stop." : "No stop."}</b> ${nsMsg(k).replace(/^No stop\. /, "")}</p><div class="nsb"><button type="button" data-ns="add">Add a stop</button><button type="button" class="gh sm" data-ns="go">${k === "side" ? "Save anyway" : "Save without a stop"}</button></div>`;
    f.after(w);
    if (f.elements.s) {
      f.elements.s.classList.add("nsbad");
      f.elements.s.focus();
    }
  },
  true
);
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-ns]");
  if (!b) return;
  const f = $("tf"),
    w = $("nsw");
  if (!f) return;
  if (b.dataset.ns === "add") {
    if (f.elements.s) f.elements.s.focus();
    return;
  }
  if (w) w.remove();
  f.dataset.ns = "1";
  f.requestSubmit();
});
// Typing a stop clears the red mark.
document.addEventListener("input", e => {
  if (e.target.name === "s" && e.target.form && e.target.form.id === "tf") {
    e.target.classList.remove("nsbad");
    const w = $("nsw");
    if (w && num(e.target.value) > 0) w.remove();
  }
});

// The trade page: a red note when the stop is missing or on the wrong side.
function nsPage(t) {
  const k = nsBad(t.dir, t.e, t.s);
  return k
    ? `<p class="nsw nsin" role="note"><b>${k === "side" ? "Check the stop." : "No stop."}</b> ${nsMsg(k).replace(/^No stop\. /, "")}</p>`
    : "";
}

// Dashboard: trades without a stop compared to trades with one (closed trades).
function nsCard() {
  const cl = S.trades.filter(t => t.x != null),
    no = cl.filter(t => t.s == null),
    yes = cl.filter(t => t.s != null);
  if (!no.length) return "";
  const sum = a => a.reduce((s, t) => s + pnl(t), 0),
    avg = a => (a.length ? sum(a) / a.length : 0),
    c = v => (v > 0 ? "pos" : v < 0 ? "neg" : "");
  return `<div class="card nsc"><h2>Trades without a stop</h2><div class="nsg"><div><small>Without a stop</small><b class="ltn">${no.length}</b><span class="${c(avg(no))}" data-nt>${tr("Average")} ${$f(avg(no), 0)}</span></div><div><small>With a stop</small><b class="ltn">${yes.length}</b><span class="${c(avg(yes))}" data-nt>${tr("Average")} ${$f(avg(yes), 0)}</span></div></div><p class="mut sm">A stop decides your loss before the trade starts. Add one to every trade, also to the open ones.</p></div>`;
}

// Partial sales on the trade page.
function psUI(t) {
  const ps = t.ps || [],
    sg = t.dir === "Short" ? -1 : 1,
    r = risk(t),
    left = rem(t),
    rows = ps
      .map((x, i) => {
        const p = (x.p - t.e) * x.n * sg;
        return `<li><span data-nt>${esc(x.d)}</span><span data-nt>${x.n} × ${$f(x.p, 2)}</span><b class="${p >= 0 ? "pos" : "neg"}" data-nt>${$f(p, 2)}${r ? ` · ${(p / (r * (x.n / t.sh))).toFixed(1)}R` : ""}</b><button type="button" class="ib" data-ps="del" data-i="${i}" aria-label="${esc(tr("Delete") + " " + x.d)}">×</button></li>`;
      })
      .join("");
  return `<div class="tpw psw"><span>Sold in parts</span>${ps.length ? `<ul class="psl">${rows}</ul><p class="mut sm" data-nt>${esc(tr("Shares left") + ": ")}<span dir="ltr">${left} / ${t.sh}</span></p>` : ""}${
    left > 0
      ? `<div class="psf"><label class="tpf"><span>Shares sold</span><input type="number" step="any" min="0" max="${left}" inputmode="decimal" id="psn" placeholder="${left}"></label><label class="tpf"><span>Price</span><input type="number" step="any" min="0" inputmode="decimal" id="psp"></label><label class="tpf"><span>Date</span><input type="date" id="psd" value="${dkey(new Date())}" max="${dkey(new Date())}"></label><button type="button" class="gh sm" data-ps="add">+ Sell part</button></div><p class="psm" id="psm" role="alert"></p>`
      : ""
  }</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-ps]");
  if (!b || !TP) return;
  const t = S.trades.find(x => x.id === TP.id);
  if (!t) return;
  if (b.dataset.ps === "del") {
    if (!cf("Delete this part?")) return;
    t.ps.splice(+b.dataset.i, 1);
  } else {
    const n = num($("psn").value),
      p = num($("psp").value),
      d = $("psd").value,
      m = $("psm"),
      left = rem(t);
    if (!(n > 0) || n > left + 1e-9)
      return (m.textContent = tr("Shares sold: from 0 to") + " " + left + ".");
    if (!(p > 0)) return (m.textContent = tr("Please enter the price you sold at."));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < t.d)
      return (m.textContent = tr("The date must be on or after the entry date."));
    t.ps = t.ps || [];
    t.ps.push({ n, p, d });
    // Sold everything: the trade is closed at that price and date.
    if (t.x == null && rem(t) <= 1e-9) ((t.x = p), (t.xd = d));
  }
  save();
  view();
  setTimeout(() => tpDraw(), 0);
});
