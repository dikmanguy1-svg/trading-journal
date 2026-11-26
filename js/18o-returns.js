/*
 * 18o-returns.js — part of the TradeInk app script.
 *
 * My returns, my account curve and the weekly review (26.11), on the Dashboard.
 * - "My returns": today, this week, this month, this year, since the start — in $ and %,
 *   and a bar for each month of the year. Deposits and withdrawals (js/18k) are not counted as profit.
 * - "Account vs S&P 500": the account value over time, the biggest drop from a high,
 *   and the S&P 500 (SPY) from the day prices started to be kept.
 * - "My week": what closed this week, mistakes and rules, and three lines you write.
 * How the account value of a past day is known:
 *   S.eq[day] = the account value seen that day (kept every minute while the app is open, saved daily).
 *   Days before that: starting size (or deposits) + what was realized until then. Open trades
 *   on such days have no saved price, so those numbers are marked "about" (~).
 *   S.eqs[day] = SPY price that day (from our server, js/05 pxAsk style).
 * Weekly notes: S.wr[monday] = { w: what worked, n: what did not, r: next week's rule }.
 * Looks: css/13-ink-paper.css (".rt...", ".eq...", ".wr...").
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

const rtDay = (d, n) => dkey(new Date(new Date(d + "T12:00:00").getTime() + n * 864e5));
const rtToday = () => dkey(new Date());
// Monday of the week of day d.
const rtMon = d => {
  const w = new Date(d + "T12:00:00").getDay();
  return rtDay(d, -((w + 6) % 7));
};
const rtSync = () => !!(S.fx && S.fx.sync && S.fx.d && S.fx.d.length);
// Money put in (or taken out) during (a, b]. Only when the account size comes from deposits.
const rtFlow = (a, b) =>
  rtSync() ? S.fx.d.filter(r => r.d > a && r.d <= b).reduce((s, r) => s + fxSg(r), 0) : 0;
// The account's starting money on day d.
const rtBase = d =>
  rtSync() ? S.fx.d.filter(r => r.d <= d).reduce((s, r) => s + fxSg(r), 0) : S.set.pf;
// Realized until day d (parts on their dates, the rest on the exit date).
function rtReal(d) {
  let s = 0;
  S.trades.forEach(t => {
    const sg = t.dir === "Short" ? -1 : 1;
    (t.ps || []).forEach(x => {
      if (x.d <= d) s += (x.p - t.e) * x.n * sg;
    });
    if (t.x != null && (t.xd || t.d) <= d) s += (t.x - t.e) * rem(t) * sg;
  });
  return s;
}
// Was anything still open at the end of day d (so its value that day is not known)?
const rtOpenAt = d =>
  S.trades.some(t => t.d <= d && (t.x == null || (t.xd || t.d) > d)) ||
  (typeof ltD === "function" && ltD().h.length > 0);
// Account value now.
const rtNow = () => fxVal();
// Account value at the end of day d: { v, est }.
function rtAt(d) {
  const k = Object.keys(S.eq || {})
    .filter(x => x <= d)
    .sort()
    .pop();
  if (k)
    return { v: S.eq[k] + (rtReal(d) - rtReal(k)) + rtFlow(k, d), est: k !== d && rtOpenAt(d) };
  return { v: rtBase(d) + rtReal(d), est: rtOpenAt(d) };
}
// SPY at the end of day d (only from saved days, within a week).
function rtSpy(d) {
  const k = Object.keys(S.eqs || {})
    .filter(x => x <= d && x >= rtDay(d, -7))
    .sort()
    .pop();
  return k ? S.eqs[k] : null;
}
// The result of a period that starts after day a and runs until now.
function rtPer(a) {
  const s = rtAt(a),
    t = rtToday(),
    f = rtFlow(a, t),
    g = rtNow() - s.v - f,
    b = s.v + Math.max(0, f),
    sp0 = rtSpy(a),
    sp1 = (S.eqs || {})[t] || rtSpy(t);
  return {
    g,
    p: b > 0 ? (g / b) * 100 : null,
    est: s.est,
    spy: sp0 && sp1 ? (sp1 / sp0 - 1) * 100 : null
  };
}

// Keep today's account value and SPY (every minute; saved once a day).
let rtSaved = "",
  rtSpyT = 0;
function rtKeep() {
  if (!S || !S.trades || !S.set) return;
  const open = S.trades.filter(t => t.x == null);
  // Only when every open trade has a price, so the value is real.
  if (open.some(t => lp(t) == null)) return;
  const d = rtToday();
  S.eq = S.eq || {};
  S.eq[d] = Math.round(rtNow() * 100) / 100;
  if (rtSaved !== d) {
    rtSaved = d;
    const ks = Object.keys(S.eq).sort();
    while (ks.length > 1500) delete S.eq[ks.shift()];
    save();
  }
}
async function rtSpyLoad() {
  if (!U || typeof CO_URL !== "string" || !CO_URL || Date.now() - rtSpyT < 6e5) return;
  rtSpyT = Date.now();
  try {
    const tok = await U.getIdToken(),
      r = await fetch(CO_URL + "/px?s=SPY", { headers: { Authorization: "Bearer " + tok } }),
      j = r.ok ? await r.json() : null,
      v = j && j.p && +j.p.SPY;
    if (v > 0) {
      S.eqs = S.eqs || {};
      S.eqs[rtToday()] = v;
    }
  } catch (e) {}
}
setInterval(() => {
  rtKeep();
  if (tab === "dash") rtSpyLoad();
}, 6e4);

const rtCls = v => (v > 0.0001 ? "pos" : v < -0.0001 ? "neg" : "");
const rtPct = (p, est) =>
  p == null ? "–" : (est ? "~" : "") + (p > 0 ? "+" : "") + p.toFixed(1) + "%";
const rtUsd = g => (g >= 0 ? "+" : "−") + $f(Math.abs(g), 0);

// The "My returns" card.
function rtCard() {
  if (!S.trades.length && !(S.fx && S.fx.d && S.fx.d.length)) return "";
  rtKeep();
  const t = rtToday(),
    y = t.slice(0, 4),
    P = [
      ["Today", rtDay(t, -1)],
      ["This week", rtDay(rtMon(t), -1)],
      ["This month", rtDay(t.slice(0, 8) + "01", -1)],
      ["This year", +y - 1 + "-12-31"]
    ];
  const boxes = P.map(([l, a], i) => {
    const r = rtPer(a);
    return `<div class="rtb${i === 2 ? " on" : ""}"><small>${l}</small><b class="${rtCls(r.g)}" data-nt>${rtPct(r.p, r.est)}</b><span class="${rtCls(r.g)}" data-nt>${rtUsd(r.g)}</span>${r.spy != null ? `<em data-nt>S&amp;P ${(r.spy > 0 ? "+" : "") + r.spy.toFixed(1)}%</em>` : ""}</div>`;
  });
  // Since the start: the money put in vs the value now.
  const base = rtSync() ? fxNet() : S.set.pf,
    ga = rtNow() - base;
  boxes.push(
    `<div class="rtb"><small>Since the start</small><b class="${rtCls(ga)}" data-nt>${rtPct(base > 0 ? (ga / base) * 100 : null)}</b><span class="${rtCls(ga)}" data-nt>${rtUsd(ga)}</span></div>`
  );
  // A bar for each month of this year.
  const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    cur = +t.slice(5, 7),
    ms = [];
  let est = P.some(([, a]) => rtAt(a).est);
  for (let m = 1; m <= 12; m++) {
    if (m > cur) {
      ms.push(null);
      continue;
    }
    const k = y + "-" + String(m).padStart(2, "0"),
      a = rtDay(k + "-01", -1),
      b =
        m === cur
          ? t
          : rtDay(
              (m === 12 ? +y + 1 + "-01" : y + "-" + String(m + 1).padStart(2, "0")) + "-01",
              -1
            ),
      s = rtAt(a),
      e = m === cur ? { v: rtNow(), est: false } : rtAt(b),
      g = e.v - s.v - rtFlow(a, b);
    if (s.est || e.est) est = true;
    ms.push({ k, g, n: MN[m - 1] });
  }
  const mx = Math.max(1, ...ms.filter(Boolean).map(x => Math.abs(x.g)));
  const bars = ms
    .map((x, i) =>
      x
        ? `<button type="button" class="rtm" data-rtm="${x.k}" title="${esc(tr(x.n) + " " + rtUsd(x.g))}" aria-label="${esc(tr(x.n) + " " + rtUsd(x.g))}"><i class="${rtCls(x.g)}" style="height:${(rtCls(x.g) ? Math.max(3, (Math.abs(x.g) / mx) * 100) : 2).toFixed(0)}%"></i><span>${MN[i]}</span></button>`
        : `<span class="rtm off"><i></i><span>${MN[i]}</span></span>`
    )
    .join("");
  return `<div class="card rtc"><p class="hk" aria-hidden="true">how it went —</p><h2>My returns</h2>
<div class="rtg">${boxes.join("")}</div>
<div class="rtbars" role="group" aria-label="${esc(tr("Profit or loss by month"))}">${bars}</div>
<p class="mut sm">Press a month to open its report. Returns are on the whole account (open trades at today's price, long-term included). Deposits and withdrawals are not counted as profit.${est ? ` <span>~ = about: on days before TradeInk kept your account value, open trades are counted at their entry price. From today the value is kept every day.</span>` : ""}</p></div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-rtm]");
  if (!b) return;
  MB.m = b.dataset.rtm;
  MB.y = +MB.m.slice(0, 4);
  tab = "mon";
  view();
  scrollTo(0, 0);
});

// "Account vs S&P 500": the value over time and the biggest drop from a high.
function eqCard() {
  if (!S.trades.some(t => t.x != null || (t.ps || []).length)) return "";
  const t = rtToday(),
    first = S.trades.reduce((m, x) => (x.d < m ? x.d : m), t),
    ds = new Set([rtDay(first, -1), t]);
  S.trades.forEach(x => {
    if (x.x != null) ds.add(x.xd || x.d);
    (x.ps || []).forEach(p => ds.add(p.d));
  });
  Object.keys(S.eq || {}).forEach(d => d >= first && ds.add(d));
  if (rtSync()) S.fx.d.forEach(r => r.d >= first && ds.add(r.d));
  const D = [...ds].filter(d => d <= t).sort(),
    // Value minus money put in since the first day: only the trading result moves the line.
    f0 = D[0],
    pts = D.map(d => ({ d, v: (d === t ? rtNow() : rtAt(d).v) - rtFlow(f0, d) }));
  if (pts.length < 2) return "";
  // Biggest drop from a high.
  let hi = pts[0],
    dd = { p: 0 };
  pts.forEach(p => {
    if (p.v > hi.v) hi = p;
    const x = hi.v > 0 ? (p.v / hi.v - 1) * 100 : 0;
    if (x < dd.p) dd = { p: x, a: hi.d, b: p.d };
  });
  // SPY, scaled to start where the account is on its first saved SPY day.
  const sk = Object.keys(S.eqs || {})
      .filter(d => d >= f0)
      .sort(),
    sp = [];
  if (sk.length >= 2) {
    const s0 = S.eqs[sk[0]],
      v0 = (pts.find(p => p.d >= sk[0]) || pts[pts.length - 1]).v;
    sk.forEach(d => sp.push({ d, v: (v0 * S.eqs[d]) / s0 }));
  }
  const W = 720,
    H = 220,
    all = pts.concat(sp),
    lo = Math.min(...all.map(p => p.v)),
    top = Math.max(...all.map(p => p.v)),
    t0 = new Date(f0).getTime(),
    t1 = Math.max(t0 + 864e5, new Date(t).getTime()),
    X = d => (((new Date(d).getTime() - t0) / (t1 - t0)) * (W - 20) + 10).toFixed(1),
    Y = v => (H - 18 - ((v - lo) / (top - lo || 1)) * (H - 36)).toFixed(1),
    line = a => a.map((p, i) => (i ? "L" : "M") + X(p.d) + " " + Y(p.v)).join(" ");
  const g = rtNow() - rtFlow(f0, t) - pts[0].v,
    gp = pts[0].v > 0 ? (g / pts[0].v) * 100 : null,
    spp = sp.length ? (sp[sp.length - 1].v / sp[0].v - 1) * 100 : null;
  return `<div class="card eqc"><p class="hk" aria-hidden="true">the big picture —</p><h2>My account vs the S&amp;P 500</h2>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tr("Account value over time"))}">${dd.p < -0.05 ? `<rect x="${X(dd.a)}" y="0" width="${Math.max(2, X(dd.b) - X(dd.a))}" height="${H}" class="eqdd"/>` : ""}${sp.length ? `<path d="${line(sp)}" class="eqs"/>` : ""}<path d="${line(pts)}" class="eql"/></svg>
<div class="eqk"><span><i class="eqkl"></i><span>My account</span> <b class="${rtCls(g)}" data-nt>${rtPct(gp)}</b></span>${spp != null ? `<span><i class="eqks"></i><span>S&amp;P 500</span> <b data-nt>${(spp > 0 ? "+" : "") + spp.toFixed(1)}%</b> <small class="mut" data-nt>${esc(tr("since") + " " + sk[0])}</small></span>` : `<span class="mut">The S&amp;P 500 line starts from the day its price is kept.</span>`}<span><span>Biggest drop from a high</span> <b class="neg" data-nt>${dd.p < -0.05 ? dd.p.toFixed(1) + "%" : "–"}</b></span></div></div>`;
}

// "My week": the weekly review.
let WR = null;
function wrCard() {
  const t = rtToday(),
    m = WR || rtMon(t),
    end = rtDay(m, 6),
    cl = S.trades.filter(x => x.x != null && (x.xd || x.d) >= m && (x.xd || x.d) <= end),
    pl = cl.reduce((s, x) => s + pnl(x), 0),
    rs = cl.map(aR).filter(r => r != null),
    R = rs.reduce((a, b) => a + b, 0),
    mk = {},
    rk = cl.filter(x => x.rk),
    ok = rk.filter(x => x.rk === "y").length,
    w = (S.wr || {})[m] || {},
    wd = new Date(t + "T12:00:00").getDay();
  cl.forEach(x => (x.mk || []).forEach(k => (mk[k] = (mk[k] || 0) + 1)));
  const mks = Object.keys(mk)
    .map(k => tr(typeof DMK !== "undefined" ? DMK[k] || k : k) + " ×" + mk[k])
    .join(", ");
  const nm = d => d.slice(8) + "." + d.slice(5, 7);
  const ta = (k, l, ph) =>
    `<label class="wrl"><span>${l}</span><textarea data-wr="${k}" rows="1" maxlength="500" placeholder="${esc(tr(ph))}">${esc(w[k] || "")}</textarea></label>`;
  return `<div class="card wrc${!WR && (wd === 5 || wd === 6 || wd === 0) ? " now" : ""}"><p class="hk" aria-hidden="true">end of the week —</p><div class="wrh"><h2><span>My week</span> <span data-nt dir="ltr">${nm(m)}–${nm(end)}</span></h2><span class="tg2"><button type="button" class="gh sm" data-wrw="-1" aria-label="${esc(tr("Previous week"))}">‹</button><button type="button" class="gh sm" data-wrw="1" aria-label="${esc(tr("Next week"))}"${m >= rtMon(t) ? " disabled" : ""}>›</button></span></div>
<div class="wrs"><div><small>Trades closed</small><b class="ltn">${cl.length}</b></div><div><small>P&amp;L</small><b class="${rtCls(pl)}" data-nt>${cl.length ? rtUsd(pl) : "–"}</b></div><div><small>R</small><b class="${rtCls(R)}" data-nt>${rs.length ? (R > 0 ? "+" : "") + R.toFixed(1) + "R" : "–"}</b></div><div><small>Kept my rules</small><b data-nt dir="ltr">${rk.length ? ok + " / " + rk.length : "–"}</b></div></div>
${mks ? `<p class="wrmk"><span>Mistakes</span>: <b class="neg" data-nt>${esc(mks)}</b></p>` : ""}
${ta("w", "What worked", "For example: I waited for the pullback")}${ta("n", "What did not work", "For example: I entered in the first 5 minutes")}${ta("r", "My rule for next week", "For example: no entries before 16:45")}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-wrw]");
  if (!b) return;
  const t = rtToday(),
    m = rtDay(WR || rtMon(t), 7 * +b.dataset.wrw);
  WR = m >= rtMon(t) ? null : m;
  view();
  const n = document.querySelector(`[data-wrw="${b.dataset.wrw}"]`);
  if (n && !n.disabled) n.focus();
});
document.addEventListener("change", e => {
  const el = e.target.closest && e.target.closest("[data-wr]");
  if (!el) return;
  const m = WR || rtMon(rtToday()),
    v = el.value.trim().slice(0, 500);
  S.wr = S.wr || {};
  const w = (S.wr[m] = S.wr[m] || {});
  if (v) w[el.dataset.wr] = v;
  else delete w[el.dataset.wr];
  if (!Object.keys(w).length) delete S.wr[m];
  save();
});
