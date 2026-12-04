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
  // Closed trades in the order they closed (exit date), like the monthly report (4.12).
  const xdOf = t => t.xd || t.d,
    cl = S.trades.filter(t => t.x != null).sort((a, b) => (xdOf(a) < xdOf(b) ? -1 : 1)),
    P = cl.map(pnl),
    // The balance is the account value now: open trades at the live price and long-term included,
    // the same number as the top card (acctNow in js/04), so it moves with the prices.
    bal = acctNow(),
    mo = dkey(new Date()).slice(0, 7),
    mp = cl.filter(t => xdOf(t).slice(0, 7) === mo).reduce((s, t) => s + pnl(t), 0),
    // This month's % is on the account at the start of the month, not the starting size.
    mb = acct() - mp,
    mpc = mb > 0 ? (mp / mb) * 100 : 0,
    Rs = cl.map(aR).filter(x => x != null),
    avR = Rs.length ? Rs.reduce((a, b) => a + b, 0) / Rs.length : null,
    withStop = S.trades.filter(t => t.s != null).length,
    stopPc = S.trades.length ? Math.round((withStop / S.trades.length) * 100) : null;
  // The equity line: account value after each closed trade.
  let c = S.set.pf;
  const pts = [c, ...P.map(p => (c += p))];
  // The last point is the account now (open trades and long-term at today's prices).
  if (Math.abs(bal - c) > 0.005) pts.push(bal);
  const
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
  // What the balance is made of (4.12): free cash + open trades now + long-term now = the balance.
  const LTb = S.lt && Array.isArray(S.lt.h) && S.lt.h.length ? ltTot() : null,
    opV = S.trades.reduce((a, t) => a + (t.x == null ? t.e * t.sh + (fl(t) || 0) : 0), 0),
    part = (l, v, d) =>
      `<span class="pdpt"><small>${tr(l)}</small><b data-nt>${$f(v)}</b>${d == null || !v ? "" : `<em class="${d > 0 ? "up" : d < 0 ? "dn" : ""}" data-nt><bdi>${d >= 0 ? "+" : "-"}${$f(Math.abs(d))}</bdi></em>`}</span>`,
    parts = `<div class="pdpts">${part("Free cash", cash())}${part("Open trades", opV, S.trades.reduce((a, t) => a + (fl(t) || 0), 0))}${LTb ? part("Long-term", LTb.val, LTb.pl) : ""}</div>`;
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
  const mcl = cl.filter(t => xdOf(t).slice(0, 7) === mo),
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
    heads = (typeof LANG !== "undefined" && LANG === "he" ? ["א", "ב", "ג", "ד", "ה", "ו", "ש"] : ["S", "M", "T", "W", "T", "F", "S"]).map(d => `<span class="ph">${d}</span>`).join(""),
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
  return `<div class="pdh"><div class="card pdb"><small class="pdl">${tr("Account balance")}</small><div class="pdn" data-nt>${$f(bal)}</div>${parts}<div class="pdcs">${chips}</div><div class="pdch">${chart}</div></div><div class="card pdk"><small class="pdl">Wick</small><div class="pdkr">${wick}<p class="pdbb">${esc(msg)}</p></div>${bars}</div></div>${row2}`;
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
    yt = setTimeout(() => {
      proYN();
      proSide();
    }, 30);
  });
  const go = () => {
    const v = document.getElementById("v");
    if (v) mo.observe(v, { childList: true, subtree: true });
    proYN();
    proSide();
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

/* ---- New trade tab (Pro look): stop first. Ticker, entry, a stop slider, size and risk worked out
   from your settings, a live checklist, Wick's note. Saves the same trade the journal form saves,
   and only with a stop. ---- */
let NT = { t: "", dir: "Long", e: "", s: "", g: "", pc: 0, th: "" };
const ntN = v => (v === "" || v == null || isNaN(+v) ? null : +v);
function ntCalc() {
  const e = ntN(NT.e),
    L = NT.dir !== "Short",
    s = ntN(NT.s),
    sOk = e != null && s != null && (L ? s < e : s > e),
    g0 = ntN(NT.g),
    // Risk and size on the current account (size + closed P&L), like the risk calculator (4.12).
    risk$ = acct() * S.set.mr,
    per = sOk ? Math.abs(e - s) : null,
    byRisk = per ? Math.floor(risk$ / per) : 0,
    byAlloc = e ? Math.floor((acct() * S.set.al) / e) : 0,
    sh = sOk ? Math.max(0, Math.min(byRisk, byAlloc)) : 0,
    tg = g0 != null ? g0 : sOk ? e + (L ? 1 : -1) * per * S.set.rr : null,
    realRisk = sOk ? sh * per : 0,
    pos = e ? sh * e : 0,
    rr = sOk && tg != null && per ? Math.abs(tg - e) / per : null,
    gOk = sOk && tg != null && (L ? tg > e : tg < e);
  return { e, s, sOk, tg, sh, realRisk, pos, rr, gOk, risk$, L, per,
    ck: [
      sOk,
      sOk && realRisk <= risk$ * 1.0001,
      sOk && gOk && rr >= S.set.rr * 0.999,
      sOk && pos <= acct() * S.set.al * 1.0001
    ] };
}
function proNew() {
  if (!document.documentElement.classList.contains("th-p")) return "";
  const c = ntCalc(),
    lbl = (k, v, id) => `<div class="ntb"><small>${tr(k)}</small><b id="${id}" data-nt>${v}</b></div>`,
    ck = [
      tr("Stop set before entry"),
      `${tr("Risk within")} ${(S.set.mr * 100).toFixed(S.set.mr * 100 % 1 ? 1 : 0)}% ${tr("of the account")}`,
      `${tr("Reward / risk at least")} ${S.set.rr}:1`,
      `${tr("Position up to")} ${Math.round(S.set.al * 100)}% ${tr("of the account")}`
    ];
  return `<div class="pdh ntw"><form class="card" id="ntf" autocomplete="off">
    <div class="pdt2"><h2>${tr("New trade")} <span id="nt-tt">${esc(NT.t || "")}</span></h2><span class="ntd"><button type="button" class="yn${NT.dir === "Long" ? " on y" : ""}" data-ntd="Long">${tr("Long")}</button><button type="button" class="yn${NT.dir === "Short" ? " on n" : ""}" data-ntd="Short">${tr("Short")}</button></span></div>
    <div class="ntq">${[...new Set([...S.wl.map(w => w.t), ...S.trades.filter(t => t.x == null).map(t => t.t)])].slice(0, 10).map(t => `<button type="button" class="sg" data-ntt="${esc(t)}">${esc(t)}</button>`).join("")}</div>
    <div class="ntr"><label>${tr("Ticker")}<input id="nt-t" value="${esc(NT.t)}" maxlength="10" style="text-transform:uppercase" required></label>
    <label>${tr("Entry")}<input id="nt-e" type="number" step="any" value="${esc(NT.e)}" required></label>
    <label>${tr("Target")}<input id="nt-g" type="number" step="any" value="${esc(NT.g)}" placeholder="${tr("Auto")}"></label>
    <label>${tr("Stop")}<input id="nt-s" type="number" step="any" value="${esc(NT.s)}" required></label></div>
    <div class="ntl"><span>${tr("Stop distance")}</span><b id="nt-sv"></b></div>
    <input id="nt-sl" class="ntsl" type="range" min="0" max="15" step="0.1" value="${NT.pc}" aria-label="${tr("Stop distance")}">
    <div class="ntq ntt"><button type="button" class="sg" data-ntz="1" aria-label="Zoom in">+</button><button type="button" class="sg" data-ntz="-1" aria-label="Zoom out">−</button>${NTF.map(f => `<button type="button" class="sg${(NT.tf || "1day") === f ? " on" : ""}" data-ntf="${f}">${NTFL[f]}</button>`).join("")}</div>
    <div class="ntcap" id="nt-cap" dir="ltr"></div>
    <div class="ntcw"><svg id="nt-ch" viewBox="0 0 600 150" preserveAspectRatio="none" role="img" aria-label="${tr("Drag the lines to set entry, target and stop")}"></svg><div id="nt-lb" dir="ltr"></div></div>
    <div class="ntg">${lbl("Shares", "–", "nt-sh")}${lbl("Position size", "–", "nt-ps")}${lbl("Risk", "–", "nt-rk")}${lbl("Reward / risk", "–", "nt-rr")}</div>
    <ul class="ntc">${ck.map((x, i) => `<li id="nt-c${i}"><i></i>${x}</li>`).join("")}</ul>
    <label>${tr("Reason for entry")}<textarea id="nt-th" rows="2">${esc(NT.th)}</textarea></label>
    <div class="ntf"><button class="cta" id="nt-go" type="submit" disabled>${tr("Save trade")}</button><small id="nt-msg" class="mut"></small></div>
  </form>
  <div class="card pdk"><small class="pdl">Wick</small><div class="pdkr"><svg class="pdw" id="nt-wk" viewBox="0 0 64 100" aria-hidden="true"></svg><p class="pdbb" id="nt-wb"></p></div>
  <div class="pdp"><span>${tr("Max risk per trade")}</span><b data-nt>${$f(acct() * S.set.mr)}</b></div><div class="pdp"><span>${tr("Account")}</span><b data-nt>${$f(acct())}</b></div></div></div>`;
}
function ntUpd() {
  const f = document.getElementById("ntf");
  if (!f) return;
  const c = ntCalc(),
    $i = id => document.getElementById(id),
    sg = $i("nt-sv"),
    pc = +NT.pc;
  sg.textContent = c.sOk ? `${$f(c.s, 2)} (${(Math.abs(c.e - c.s) / c.e * 100).toFixed(1)}%)` : tr("Not set");
  $i("nt-tt").textContent = NT.t.toUpperCase();
  $i("nt-sh").textContent = c.sOk ? c.sh : "–";
  $i("nt-ps").textContent = c.sOk ? $f(c.pos) : "–";
  $i("nt-rk").textContent = c.sOk ? $f(c.realRisk) : "–";
  $i("nt-rr").textContent = c.rr != null && c.gOk ? c.rr.toFixed(1) + ":1" : "–";
  c.ck.forEach((v, i) => ($i("nt-c" + i).className = v ? "y" : "n"));
  const ok = !!(NT.t.trim() && c.e && c.sOk && c.sh > 0);
  $i("nt-go").disabled = !ok;
  $i("nt-msg").textContent = !c.sOk ? tr("Cannot save without a stop") : c.sh < 1 ? tr("Size is zero: stop is too far for your risk") : "";
  // The ladder: target, entry, stop.
  const e = c.e,
    lv = [c.tg, e, c.sOk ? c.s : null].filter(x => x != null),
    cd = ntVis();
  if (NT.t.length > 0 && cd === undefined) {
    clearTimeout(NT._tm);
    NT._tm = setTimeout(() => ntCandles(NT.t), 450);
  }
  let svg = "";
  const labs = [];
  if ((e && lv.length > 1) || cd) {
    const all2 = cd ? lv.concat(cd.map(k => k.slice(0, 4)).flat()) : lv;
    let hi = Math.max(...all2),
      lo = Math.min(...all2);
    const pad = (hi - lo) * 0.08 || hi * 0.01;
    hi += pad;
    lo -= pad;
    if (NT._frz) {
      hi = NT._frz.hi;
      lo = NT._frz.lo;
    }
    const sp = hi - lo || 1,
      Y = v => 8 + ((hi - v) / sp) * 134;
    NT._sc = { hi, lo, sp };
    const cw = cd ? 600 / cd.length : 0,
      candles = cd
        ? cd.map(([o, h, l, k], i) => {
            const x = i * cw + cw / 2,
              up = k >= o,
              col = up ? "var(--p-up)" : "var(--p-dn)";
            return `<line x1="${x}" x2="${x}" y1="${Y(h)}" y2="${Y(l)}" stroke="${col}" stroke-width="1.4" vector-effect="non-scaling-stroke"/><rect x="${x - cw * 0.3}" width="${cw * 0.6}" y="${Math.min(Y(o), Y(k))}" height="${Math.max(1.5, Math.abs(Y(o) - Y(k)))}" fill="${col}"/>`;
          }).join("")
        : "",
      ln = (v, nm, col) => {
        labs.push(`<span class="ntl" style="top:${(Y(v) / 150) * 100}%;color:${col}"><bdi>${esc(nm)}</bdi> <bdi>${$f(v, 2)}</bdi></span>`);
        return `<line x1="0" x2="600" y1="${Y(v)}" y2="${Y(v)}" stroke="${col}" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>`;
      };
    const zone = (a, b, col) =>
      `<rect x="0" width="600" y="${Math.min(Y(a), Y(b))}" height="${Math.abs(Y(a) - Y(b))}" fill="${col}" opacity=".13"/>`;
    svg =
      candles +
      (c.tg != null && e ? zone(c.tg, e, "var(--p-up)") : "") +
      (c.sOk ? zone(e, c.s, "var(--p-dn)") : "") +
      (c.tg != null ? ln(c.tg, tr("Target"), "var(--p-up)") : "") +
      (e ? ln(e, tr("Entry"), "var(--p-ac)") : "") +
      (c.sOk ? ln(c.s, tr("Stop"), "var(--p-dn)") : "");
  }
  if (!svg) svg = [["Target", 30, "var(--p-up)"], ["Entry", 75, "var(--p-ac)"], ["Stop", 120, "var(--p-dn)"]].map(([n, y, col]) => {
    labs.push(`<span class="ntl" style="top:${(y / 150) * 100}%;color:${col};opacity:.6"><bdi>${tr(n)}</bdi></span>`);
    return `<line x1="0" x2="600" y1="${y}" y2="${y}" stroke="${col}" stroke-dasharray="5 7" opacity=".4" vector-effect="non-scaling-stroke"/>`;
  }).join("");
  const fd = d => String(d || "").replace(/:00$/, "").slice(0, 16),
    cap = $i("nt-cap");
  if (cap && !NT._hv) cap.textContent = cd && cd[0] && cd[0][4] ? `${tr("First candle")}: ${fd(cd[0][4])} · ${tr("Last")}: ${fd(cd[cd.length - 1][4])}` : "";
  const er = NTE[ntK()];
  if (er && !cd) labs.push(`<span class="ntl ntle"><bdi>${tr("No candles")}: ${er === 503 ? "no server key" : er === 401 ? "sign in again" : er === 404 ? "no data for this ticker" : er === 429 ? "limit, try later" : er}</bdi></span>`);
  $i("nt-ch").innerHTML = svg;
  $i("nt-lb").innerHTML = labs.join("");
  $i("nt-wk").innerHTML = document.querySelector(".pdw") ? "" : "";
  const bub = !NT.t.trim() ? tr("Pick a ticker.") : !c.e ? tr("Enter the price.") : !c.sOk ? tr("No stop, no trade. Set the stop first.") : c.sh < 1 ? tr("The stop is too far for your risk limit.") : `${tr("Risk")} ${$f(c.realRisk)} · ${(c.realRisk / S.set.pf * 100).toFixed(2)}% ${tr("of the account")}`;
  $i("nt-wb").textContent = bub;
}
function ntFace() {
  const w = document.getElementById("nt-wk");
  if (!w) return;
  const c = ntCalc(),
    mouth = c.sOk ? "M22 58q10 9 20 0" : "M22 62q10 -6 20 0";
  w.innerHTML = `<path d="M32 4v14" stroke="var(--p-ac)" stroke-width="4" stroke-linecap="round"/><rect x="8" y="16" width="48" height="66" rx="20" fill="var(--p-ac)"/><circle cx="23" cy="44" r="4" fill="var(--p-acx)"/><circle cx="41" cy="44" r="4" fill="var(--p-acx)"/><path d="${mouth}" stroke="var(--p-acx)" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M32 82v14" stroke="var(--p-ac)" stroke-width="4" stroke-linecap="round"/>`;
}
document.addEventListener("input", e => {
  const t = e.target;
  if (!t.closest || !t.closest("#ntf")) return;
  const id = t.id;
  if (id === "nt-t") {
    NT.t = t.value.toUpperCase().replace(/[^A-Z.\-]/g, "");
    if (!NT.e && S.px && +S.px[NT.t] > 0) {
      NT.e = String(S.px[NT.t]);
      document.getElementById("nt-e").value = NT.e;
    }
  } else if (id === "nt-e") NT.e = t.value;
  else if (id === "nt-g") NT.g = t.value;
  else if (id === "nt-th") NT.th = t.value;
  else if (id === "nt-s") {
    NT.s = t.value;
    const c = ntCalc();
    NT.pc = c.sOk ? Math.min(15, +(Math.abs(c.e - c.s) / c.e * 100).toFixed(1)) : 0;
    document.getElementById("nt-sl").value = NT.pc;
  } else if (id === "nt-sl") {
    NT.pc = +t.value;
    const e = ntN(NT.e);
    if (e && NT.pc > 0) {
      NT.s = (e * (1 - (NT.dir === "Short" ? -1 : 1) * NT.pc / 100)).toFixed(2);
    } else NT.s = "";
    document.getElementById("nt-s").value = NT.s;
  }
  ntUpd();
  ntFace();
});
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-ntd]");
  if (!b) return;
  NT.dir = b.dataset.ntd;
  const e0 = ntN(NT.e);
  if (e0 && NT.pc > 0) NT.s = (e0 * (1 - (NT.dir === "Short" ? -1 : 1) * NT.pc / 100)).toFixed(2);
  view();
});
document.addEventListener("submit", async e => {
  if (e.target.id !== "ntf") return;
  e.preventDefault();
  const c = ntCalc();
  if (!(NT.t.trim() && c.e && c.sOk && c.sh > 0)) return;
  if (!tk(NT.t)) return;
  if (dkey(new Date()) && dayLim() && !(await cf(tr(dayLim()) + " " + tr("Add this trade anyway?")))) return;
  S.trades.push({
    id: "t" + Date.now(),
    d: dkey(new Date()),
    t: tk(NT.t),
    dir: NT.dir,
    e: c.e,
    s: c.s,
    tg: ntN(NT.g) != null ? ntN(NT.g) : +c.tg.toFixed(2),
    sh: c.sh,
    m: null,
    th: NT.th,
    x: null
  });
  if (typeof scrDone === "function" && scrDone()) scrNew();
  NT = { t: "", dir: "Long", e: "", s: "", g: "", pc: 0, th: "" };
  save();
  tab = "jr";
  view();
});
// After a tab is drawn: fill the live parts of New trade.
// Legal / risk notes stay visible: the Pro look hides explanatory sentences, but never these.
const PRO_LEGAL = /recommend|investment advice|not advice|illustrat|delayed|educational|past performance|המלצה|ייעוץ השקעות|להמחשה|מושהים|מעוכבים|ביצועי עבר/i;
function proLegal() {
  document.querySelectorAll("#v p, #v small, #v .mut, #v .scleg").forEach(el => {
    if (!el.classList.contains("keep") && PRO_LEGAL.test(el.textContent || "")) el.classList.add("keep");
  });
}
function proNewAfter() {
  proLegal();
  if (tab !== "nt") return;
  ntUpd();
  ntFace();
}
if (typeof TABH !== "undefined" && TABH.jr && !TABH.nt) TABH.nt = TABH.jr;

// Phone: tapping a menu item closes the side drawer.
document.addEventListener("click", e => {
  if (e.target.closest("#nav button")) {
    const t = document.querySelector(".tr.open");
    if (t) t.classList.remove("open");
  }
});

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-ntt]");
  if (!b) return;
  NT.t = b.dataset.ntt;
  NT.e = S.px && +S.px[NT.t] > 0 ? String(S.px[NT.t]) : NT.e;
  view();
});

// Daily pulse: a side card with today's score, like the mockup.
function proSide() {
  const v = document.getElementById("v");
  if (!v || !document.documentElement.classList.contains("th-p") || tab !== "pulse" || !S || !S.pulse) return;
  const yes = S.pulse.filter(x => x === "Yes").length,
    n = S.pulse.length,
    ans = S.pulse.filter(x => x).length,
    html = `<small class="pdl">${tr("Your status today")}</small><div class="pds2"><b>${yes}</b>/${n}</div><small class="mut">${ans === n ? tr("All questions answered") : tr("Answer all questions")}</small><div class="pbar"><i style="width:${n ? Math.round(yes / n * 100) : 0}%"></i></div>`;
  let c = document.getElementById("pside");
  if (!c) {
    c = document.createElement("div");
    c.id = "pside";
    c.className = "card";
  }
  if (c.dataset.k !== html) {
    c.dataset.k = html;
    c.innerHTML = html;
  }
  if (c.parentNode !== v) v.appendChild(c);
}

// Strategy page in the Pro look: your rules + a profile card; the long setup form is folded away.
function proStr() {
  const st = S.st || {},
    sty = STY[st.style] ? tr(STY[st.style]) : tr("Not set"),
    prof = (S.prof || []).map(k => tr(PRN[k] || k)).join(" · "),
    pct = v => `${(v * 100).toFixed(v * 100 % 1 ? 1 : 0)}%`,
    row = (a, b) => `<div class="pdp"><span>${a}</span><b>${b}</b></div>`,
    full = strPage(),
    rc = rulesCard(),
    form = full.slice(0, full.length - rc.length - pcard().length),
    rules = rc.replace('<div class="card" id="rules">', '<div id="rules">');
  return `<div class="pdh ntw"><div class="card pstr"><small class="pdl">${tr("Your strategy")}</small><h2>${esc(prof || sty)}${prof ? ` <span class="mut">· ${esc(sty)}</span>` : ""}</h2>${rules}</div>
  <div class="card pdk"><small class="pdl">${tr("Profile")}</small>${row(tr("Style"), esc(sty))}${row(tr("Risk per trade"), pct(S.set.mr))}${row(tr("Min reward / risk"), S.set.rr + ":1")}${row(tr("Max position size"), pct(S.set.al))}${row(tr("Tools chosen"), (st.tools || []).length + (st.custom || []).length)}</div></div>
  <details class="card pstd"${S.qp || S.qs ? "" : " open"}><summary>${tr("Edit strategy")}</summary>${form.replace('<div class="card">', "<div>")}</details>`;
}

// Daily candles for the New trade chart, from our server (/candles). Cached per ticker while the page is open.
const NTC = {},
  NTE = {};
const NTF = ["5min", "15min", "1h", "4h", "1day", "1week"],
  NTFL = { "5min": "5m", "15min": "15m", "1h": "1H", "4h": "4H", "1day": "1D", "1week": "1W" };
const ntVis = () => {
  const a = NTC[ntK()];
  if (!a) return a;
  const n = Math.max(10, Math.min(a.length, NT.zm || a.length));
  return a.slice(-n);
};
const ntK = () => (NT.t || "").toUpperCase() + "|" + (NT.tf || "1day");
async function ntCandles(t) {
  t = ntK();
  if (!NT.t || NTC[t] !== undefined || typeof U === "undefined" || !U || !U.getIdToken || typeof CO_URL === "undefined" || !CO_URL) return;
  NTC[t] = null;
  try {
    const r = await fetch(`${CO_URL}/candles?s=${encodeURIComponent(NT.t.toUpperCase())}&i=${NT.tf || "1day"}`, { headers: { Authorization: "Bearer " + (await U.getIdToken()) } }),
      d = r.ok ? await r.json() : null;
    if (d && Array.isArray(d.c) && d.c.length) {
      NTC[t] = d.c;
      const ei = document.getElementById("nt-e");
      if (ei && !NT.e && t === ntK()) {
        NT.e = String(+d.c[d.c.length - 1][3].toFixed(2));
        ei.value = NT.e;
      }
    }
    else {
      NTE[t] = r.status;
      if (r.status === 429 || r.status >= 500) delete NTC[t];
    }
  } catch (e) {
    NTE[t] = "net";
    delete NTC[t];
  }
  ntUpd();
}

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-ntf]");
  if (!b) return;
  NT.tf = b.dataset.ntf;
  NT.zm = 0;
  document.querySelectorAll("[data-ntf]").forEach(x => x.classList.toggle("on", x === b));
  ntUpd();
});

// Chart: drag the target / entry / stop lines, hover for open-high-low-close.
{
  const val = (svg, ev) => {
      const r = svg.getBoundingClientRect(),
        sc = NT._sc;
      if (!sc || !r.height) return null;
      const y = ((ev.clientY - r.top) / r.height) * 150;
      return { v: sc.hi - ((y - 8) / 134) * sc.sp, y, px: ev.clientY - r.top, r };
    },
    near = (svg, ev) => {
      const g = val(svg, ev);
      if (!g) return null;
      const c = ntCalc(),
        sc = NT._sc,
        pxOf = v => ((8 + ((sc.hi - v) / sc.sp) * 134) / 150) * g.r.height,
        L = [["s", c.sOk ? c.s : null], ["g", c.tg], ["e", c.e]].filter(x => x[1] != null);
      let best = null;
      L.forEach(([k, v]) => {
        const d = Math.abs(pxOf(v) - g.px);
        if (d <= 14 && (!best || d < best.d)) best = { k, d };
      });
      return best && best.k;
    },
    setLine = (k, v) => {
      const e = ntN(NT.e),
        L = NT.dir !== "Short",
        f = x => String(Math.max(0.01, +x.toFixed(2))),
        $i = id => document.getElementById(id);
      if (k === "e") {
        NT.e = f(v);
        $i("nt-e").value = NT.e;
      } else if (k === "g") {
        NT.g = f(v);
        $i("nt-g").value = NT.g;
      } else {
        NT.s = f(v);
        $i("nt-s").value = NT.s;
        const c = ntCalc();
        NT.pc = c.sOk ? Math.min(15, +(Math.abs(c.e - c.s) / c.e * 100).toFixed(1)) : 0;
        $i("nt-sl").value = NT.pc;
      }
      ntUpd();
      ntFace();
    };
  let drag = null;
  document.addEventListener("pointerdown", ev => {
    const svg = ev.target.closest && ev.target.closest("#nt-ch");
    if (!svg) return;
    let k = near(svg, ev);
    const g = val(svg, ev);
    if (!g) return;
    if (!k) {
      const c = ntCalc();
      if (!c.e) k = "e";
      else if (!c.sOk) k = "s";
      else return;
    }
    ev.preventDefault();
    drag = { k, svg };
    NT._frz = { hi: NT._sc.hi, lo: NT._sc.lo };
    svg.setPointerCapture && svg.setPointerCapture(ev.pointerId);
    setLine(k, g.v);
  });
  document.addEventListener("pointermove", ev => {
    const svg = drag ? drag.svg : ev.target.closest && ev.target.closest("#nt-ch");
    if (!svg) return;
    if (drag) {
      const g = val(svg, ev);
      if (g) setLine(drag.k, Math.min(NT._frz.hi, Math.max(NT._frz.lo, g.v)));
      return;
    }
    const k = near(svg, ev),
      c = ntCalc();
    svg.style.cursor = k ? "ns-resize" : !c.e || !c.sOk ? "crosshair" : "default";
    const cd = ntVis(),
      cap = document.getElementById("nt-cap");
    if (!cd || !cap) return;
    const r = svg.getBoundingClientRect(),
      i = Math.min(cd.length - 1, Math.max(0, Math.floor(((ev.clientX - r.left) / r.width) * cd.length))),
      k2 = cd[i];
    NT._hv = true;
    cap.textContent = `${String(k2[4] || "").replace(/:00$/, "").slice(0, 16)}  ${tr("Open price")} ${k2[0].toFixed(2)} · ${tr("High price")} ${k2[1].toFixed(2)} · ${tr("Low price")} ${k2[2].toFixed(2)} · ${tr("Close price")} ${k2[3].toFixed(2)}`;
  });
  document.addEventListener("pointerleave", () => {}, true);
  const end = () => {
    if (drag) {
      drag = null;
      NT._frz = null;
      ntUpd();
    }
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
  document.addEventListener("pointerout", ev => {
    if (ev.target.id === "nt-ch" && !drag) {
      NT._hv = false;
      ntUpd();
    }
  });
}

// Zoom: mouse wheel over the chart or the + / − buttons (how many candles are shown; the newest stay on the right).
{
  const zoom = dir => {
    const a = NTC[ntK()];
    if (!a) return;
    const n = Math.max(10, Math.min(a.length, NT.zm || a.length));
    NT.zm = Math.max(10, Math.min(a.length, Math.round(n * (dir > 0 ? 0.7 : 1.4))));
    if (NT.zm >= a.length) NT.zm = 0;
    ntUpd();
  };
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-ntz]");
    if (b) zoom(+b.dataset.ntz);
  });
  document.addEventListener("wheel", e => {
    if (!(e.target.closest && e.target.closest("#nt-ch"))) return;
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
}
