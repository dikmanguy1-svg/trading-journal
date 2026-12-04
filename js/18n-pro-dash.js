/*
 * 18n-pro-dash.js — part of the TradeInk app script.
 *
 * The top of the Dashboard in the Espresso (Pro) look, from the mockup:
 * a price strip, the big account balance with a glowing equity line, and Wick's card.
 * Everything comes from the user's own journal. Nothing is made up: with no closed trades
 * the line is flat and says so.
 * proDash() returns "" unless the Pro look is on (html class th-p). Remove the call in
 * js/06-views-events.js (search "proDash") to undo.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */
// Indices first, then big stocks: shown in the price strip after your own stocks.
const PRO_IDX = ["SPY", "QQQ"],
  PRO_BIG = ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA"],
  PRO_MKT = [...PRO_IDX, ...PRO_BIG];
let pcOff = 0; // months back from this month, for the calendar on the Dashboard
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-pcm]");
  if (!b || b.disabled) return;
  pcOff = Math.min(0, pcOff + +b.dataset.pcm);
  view();
});
function proDash() {
  if (!document.documentElement.classList.contains("th-p")) return "";
  const cl = S.trades.filter(t => t.x != null).sort((a, b) => (a.d < b.d ? -1 : 1)),
    P = cl.map(pnl),
    bal = acct(),
    mo = new Date().toISOString().slice(0, 7),
    mp = cl.filter(t => t.d.slice(0, 7) === mo).reduce((s, t) => s + pnl(t), 0),
    mpc = S.set.pf ? (mp / S.set.pf) * 100 : 0,
    Rs = cl.map(aR).filter(x => x != null),
    avR = Rs.length ? Rs.reduce((a, b) => a + b, 0) / Rs.length : null,
    withStop = S.trades.filter(t => t.s != null).length,
    stopPc = S.trades.length ? Math.round((withStop / S.trades.length) * 100) : null;
  // The equity line: account value after each closed trade.
  let c = S.set.pf;
  const pts = [c, ...P.map(p => (c += p))],
    W = 600,
    H = 230,
    pad = 14,
    mn = Math.min(...pts),
    mx = Math.max(...pts),
    sp = mx - mn || 1,
    X = i => pad + (i * (W - 2 * pad)) / Math.max(pts.length - 1, 1),
    Y = v => pad + ((mx - v) * (H - 2 * pad - 20)) / sp + 10,
    line = pts.length > 1 ? pts.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ") : `M${pad} ${H / 2} L${W - pad} ${H / 2}`,
    lx = pts.length > 1 ? X(pts.length - 1) : W - pad,
    ly = pts.length > 1 ? Y(pts[pts.length - 1]) : H / 2;
  const chart = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Account value after each closed trade" style="direction:ltr"><defs><linearGradient id="pdg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--p-ac)" stop-opacity=".42"/><stop offset="1" stop-color="var(--p-ac)" stop-opacity="0"/></linearGradient><filter id="pdf" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>${pts.length > 1 ? `<path d="${line} L${lx} ${H} L${pad} ${H} Z" fill="url(#pdg)"/>` : ""}<path d="${line}" fill="none" stroke="var(--p-ac)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".55" filter="url(#pdf)" vector-effect="non-scaling-stroke"/><path d="${line}" fill="none" stroke="var(--p-ac2)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  const chip = (t, cls) => `<span class="pdc ${cls || ""}">${t}</span>`,
    chips =
      chip(`<bdi>${mp >= 0 ? "+" : ""}${mpc.toFixed(1)}%</bdi> ${tr("this month")}`, mp > 0 ? "up" : mp < 0 ? "dn" : "") +
      chip(`${cl.length} ${tr("closed trades")}`, "") +
      (avR == null ? "" : chip(`<bdi>R ${avR >= 0 ? "+" : ""}${avR.toFixed(2)}</bdi>`, avR > 0 ? "up" : "dn"));
  const msg =
    stopPc == null
      ? tr("No trades yet.")
      : `${tr("A stop on")} ${stopPc}% ${tr("of your trades.")}`;
  const last12 = cl.slice(-12),
    bars = last12.length
      ? `<small class="mut pdbl">${tr("Stop set on the last")} ${last12.length} ${tr("closed trades")}</small><div class="pdbars">${last12.map(t => `<i class="${t.s == null ? "no" : ""}" style="height:${t.s == null ? 28 : 100}%"></i>`).join("")}</div>`
      : "";
  const wick = `<svg class="pdw" viewBox="0 0 64 100" aria-hidden="true" focusable="false"><path d="M32 4v14" stroke="var(--p-ac)" stroke-width="4" stroke-linecap="round"/><rect x="8" y="16" width="48" height="66" rx="20" fill="var(--p-ac)"/><circle cx="23" cy="44" r="4" fill="var(--p-acx)"/><circle cx="41" cy="44" r="4" fill="var(--p-acx)"/><path d="M22 58q10 9 20 0" stroke="var(--p-acx)" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M32 82v14" stroke="var(--p-ac)" stroke-width="4" stroke-linecap="round"/></svg>`;
  // Row 2: three figures, the last 14 days, open positions.
  const W2 = cl.filter(t => pnl(t) > 0).length,
    wr = cl.length ? Math.round((W2 / cl.length) * 100) : null;
  let pk = pts[0],
    dd = 0;
  pts.forEach(v => {
    pk = Math.max(pk, v);
    dd = Math.min(dd, pk ? ((v - pk) / pk) * 100 : 0);
  });
  const mcl = cl.filter(t => t.d.slice(0, 7) === mo),
    tile = (l, v, sub, cls) =>
      `<div class="card pds"><small class="pdl">${l}</small><div class="pdv ${cls || ""}" data-nt><bdi>${v}</bdi></div><small class="mut">${sub}</small></div>`,
    tiles =
      tile(tr("Profit / loss this month"), (mp >= 0 ? "+" : "-") + $f(Math.abs(mp)), `${tr("from")} ${mcl.length} ${tr("closed trades")}`, mp > 0 ? "up" : mp < 0 ? "dn" : "") +
      tile(tr("Win rate"), wr == null ? "–" : wr + "%", wr == null ? "" : `${W2} ${tr("of")} ${cl.length}`, "") +
      tile(tr("Max drawdown"), dd ? dd.toFixed(1) + "%" : "0%", tr("from the peak"), dd < -0.05 ? "dn" : "");
  const byDay = {};
  cl.forEach(t => {
    const k = t.xd || t.d;
    byDay[k] = (byDay[k] || 0) + pnl(t);
  });
  const dk = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`,
    base0 = new Date(),
    first = new Date(base0.getFullYear(), base0.getMonth() + pcOff, 1),
    nDays = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(),
    mk = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}`,
    mvals = Object.keys(byDay)
      .filter(k => k.slice(0, 7) === mk)
      .map(k => Math.abs(byDay[k])),
    big = Math.max(1, ...mvals),
    mtot = Object.keys(byDay)
      .filter(k => k.slice(0, 7) === mk)
      .reduce((a, k) => a + byDay[k], 0),
    heads = ["א", "ב", "ג", "ד", "ה", "ו", "ש"].map(d => `<span class="ph">${d}</span>`).join(""),
    blanks = Array.from({ length: first.getDay() }, () => "<div class=\"pe\"></div>").join(""),
    cal =
      heads +
      blanks +
      Array.from({ length: nDays }, (_, i) => {
        const x = new Date(first.getFullYear(), first.getMonth(), i + 1),
          v = byDay[dk(x)],
          c = v == null ? "" : (v > 0 ? "g" : "r") + (Math.abs(v) > big * 0.5 ? "2" : "1");
        return `<div class="${c}"${v == null ? "" : ` title="${esc(dk(x))}: ${v > 0 ? "+" : "-"}${$f(Math.abs(v))}"`}>${i + 1}</div>`;
      }).join(""),
    mname = first.toLocaleDateString(typeof LANG !== "undefined" && LANG === "he" ? "he-IL" : "en-US", { month: "long", year: "numeric" }),
    opn = S.trades.filter(t => t.x == null).slice(0, 6),
    ops = opn.length
      ? opn
          .map(t => {
            const L = typeof lp === "function" ? lp(t) : null,
              chipT = t.s == null ? tr("No stop") : L == null ? tr("Stop set") : (() => {
                const r = risk(t) ? ((L - t.e) * (t.dir === "Short" ? -1 : 1)) / (Math.abs(t.e - t.s)) : null;
                return r == null ? tr("Stop set") : `R ${r >= 0 ? "+" : ""}${r.toFixed(1)}`;
              })();
            return `<div class="pdp"><b data-nt>${esc(t.t)}</b><span class="pdc ${t.s == null ? "dn" : ""}"><bdi>${chipT}</bdi></span></div>`;
          })
          .join("")
      : `<p class="mut">${tr("No open trades.")}</p>`;
  const row2 = `<div class="pd3">${tiles}</div><div class="pdh2"><div class="card"><div class="pdt2"><h2>${esc(mname)}</h2><span class="pcn"><button class="gh" data-pcm="-1" aria-label="${tr("Previous month")}">&lsaquo;</button><button class="gh" data-pcm="1" aria-label="${tr("Next month")}"${pcOff >= 0 ? " disabled" : ""}>&rsaquo;</button><b class="pcs ${mtot > 0 ? "up" : mtot < 0 ? "dn" : ""}"><bdi>${mtot >= 0 ? "+" : "-"}${$f(Math.abs(mtot))}</bdi></b></span></div><div class="pcal">${cal}</div></div><div class="card"><h2>${tr("Open trades")}</h2>${ops}</div></div>`;
  return `<div class="pdh"><div class="card pdb"><small class="pdl">${tr("Account balance")}</small><div class="pdn" data-nt>${$f(bal)}</div><div class="pdcs">${chips}</div><div class="pdch">${chart}</div></div><div class="card pdk"><small class="pdl">Wick</small><div class="pdkr">${wick}<p class="pdbb">${esc(msg)}</p></div>${bars}</div></div>${row2}`;
}

// The price strip at the top of every page in the Pro look (your open trades and watchlist).
function proTicker() {
  const on = document.documentElement.classList.contains("th-p"),
    m = document.querySelector("main");
  let el = document.getElementById("pdtk");
  if (!on || !m || !S) {
    if (el) el.remove();
    return;
  }
  const own = [...new Set([...S.trades.filter(t => t.x == null).map(t => t.t), ...S.wl.map(w => w.t)])],
    syms = [...new Set([...PRO_IDX, ...own, ...PRO_BIG])].filter(t => S.px && +S.px[t] > 0).slice(0, 16),
    base = syms.length ? Array.from({ length: Math.max(1, Math.ceil(12 / syms.length)) }, () => syms).flat() : [],
    html = syms.length
      ? `<div>${[...base, ...base].map(t => {
        const d = S.pxD && typeof S.pxD[t] === "number" ? S.pxD[t] : null;
        return `<span><b>${esc(t)}</b> ${$f(+S.px[t], 2)}${d == null ? "" : ` <i class="${d > 0 ? "u" : d < 0 ? "d" : ""}">${d > 0 ? "+" : ""}${d.toFixed(1)}%</i>`}</span>`;
      }).join("")}</div>`
      : "";
  if (!el) {
    el = document.createElement("div");
    el.id = "pdtk";
    el.className = "pdt";
    el.setAttribute("aria-label", "Your stocks");
    m.insertBefore(el, m.firstChild);
  }
  if (el.dataset.k !== html) {
    el.dataset.k = html;
    el.innerHTML = html;
  }
  el.hidden = !html;
}

// Pro look: Yes / No questions are two pill buttons (like the mockup) instead of a drop-down.
// The <select> stays in the page, hidden, and gets the same "change" event, so nothing else changes.
function proYN() {
  if (!document.documentElement.classList.contains("th-p")) return;
  document.querySelectorAll("#v select:not([data-yn])").forEach(s => {
    const o = [...s.options].map(x => x.value).join("|");
    if (o !== "|Yes|No") return;
    s.dataset.yn = "1";
    s.classList.add("ynh");
    const g = document.createElement("span");
    g.className = "ynp";
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", s.getAttribute("aria-label") || "");
    [["No", s.options[2].textContent], ["Yes", s.options[1].textContent]].forEach(([v, l]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = l;
      b.dataset.v = v;
      b.className = "yn" + (s.value === v ? " on " + (v === "Yes" ? "y" : "n") : "");
      b.setAttribute("aria-pressed", s.value === v ? "true" : "false");
      b.addEventListener("click", () => {
        s.value = s.value === v ? "" : v;
        s.dispatchEvent(new Event("change", { bubbles: true }));
      });
      g.appendChild(b);
    });
    s.after(g);
  });
}
{
  let yt = null;
  const mo = new MutationObserver(() => {
    clearTimeout(yt);
    yt = setTimeout(proYN, 30);
  });
  const go = () => {
    const v = document.getElementById("v");
    if (v) mo.observe(v, { childList: true, subtree: true });
    proYN();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
}

// Monthly report, top part in the Pro look (like the mockup): three figures, profit by weekday, Wick's note.
function proMon() {
  if (!document.documentElement.classList.contains("th-p")) return "";
  const all = S.trades.filter(t => t.x != null),
    last = all.map(t => (t.xd || t.d).slice(0, 7)).sort().pop() || new Date().toISOString().slice(0, 7),
    cl = all.filter(t => (t.xd || t.d).slice(0, 7) === last),
    net = cl.reduce((a, t) => a + pnl(t), 0),
    Y = cl.filter(t => t.rk === "y").length,
    N = cl.filter(t => t.rk === "n"),
    sc = Y + N.length ? Math.round((Y / (Y + N.length)) * 100) : null,
    cost = N.reduce((a, t) => a + pnl(t), 0),
    wr = cl.length ? Math.round((cl.filter(t => pnl(t) > 0).length / cl.length) * 100) : null,
    dn = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"],
    en = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    he = typeof LANG !== "undefined" && LANG === "he",
    by = [1, 2, 3, 4, 5].map(d => ({
      n: he ? dn[d] : en[d],
      v: cl.filter(t => new Date((t.xd || t.d) + "T12:00:00").getDay() === d).reduce((a, t) => a + pnl(t), 0)
    })),
    mx = Math.max(1, ...by.map(x => Math.abs(x.v))),
    fm = v => (v >= 0 ? "+" : "-") + $f(Math.abs(v)),
    tile = (l, v, sub, c) =>
      `<div class="card pds"><small class="pdl">${l}</small><div class="pdv ${c || ""}" data-nt><bdi>${v}</bdi></div><small class="mut">${sub}</small></div>`,
    tiles =
      tile(`${tr("Profit / loss")} ${last}`, fm(net), `${cl.length} ${tr("closed trades")}`, net > 0 ? "up" : net < 0 ? "dn" : "") +
      tile(tr("Discipline score"), sc == null ? "–" : sc + "%", sc == null ? tr("Not marked") : `${Y} ${tr("of")} ${Y + N.length}`, "") +
      tile(tr("Cost of broken rules"), N.length ? fm(cost) : "$0", `${N.length} ${tr("closed trades")}`, cost < 0 ? "dn" : ""),
    bars = by
      .map(
        x =>
          `<div class="pwr"><span>${x.n}</span><div class="pwt"><i class="${x.v < 0 ? "dn" : "up"}" style="width:${Math.max(2, (Math.abs(x.v) / mx) * 100)}%"></i></div><b class="${x.v < 0 ? "dn" : "up"}"><bdi>${fm(x.v)}</bdi></b></div>`
      )
      .join(""),
    note = wr == null ? tr("No trades yet.") : `${tr("Win rate")} ${wr}% · ${cl.length} ${tr("closed trades")}`;
  return `<div class="pd3">${tiles}</div><div class="pdh2"><div class="card"><h2>${tr("Profit by weekday")}</h2>${bars}</div><div class="card"><h2>${tr("Wick's summary")}</h2><p class="pdbb">${esc(note)}</p></div></div>`;
}
