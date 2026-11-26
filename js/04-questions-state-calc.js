/*
 * 04-questions-state-calc.js — part of the TradeInk app script.
 *
 * Question editor, tab list, saving and trade math.
 * - qblock(): one Yes/No question list with its edit mode.
 * - T: the tabs in order. tab: the open tab.
 * - save(): saves the state (to the account when logged in).
 * - Trade math: pnl, risk, rr (reward/risk), aR, account size, invested, free cash.
 * - calc(): the risk calculator.
 * - csv(): small CSV parser. clean(): checks and repairs ANY loaded data
 *   (from the cloud, this device or a backup file) before it is used. Keep it strict.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// Which question list is being edited (null = none).
let edq = null;
// The current pulse / screening questions (the user's own, or the defaults).
// Defaults fit the profile: long-term, day trader or swing (qMode in js/01).
const QP = () => (S.qp && S.qp.length ? S.qp : { lt: LPQ, day: DPQ, sw: PQ }[qMode()]),
  QS = () => (S.qs && S.qs.length ? S.qs : { lt: LSQ, day: DSQ, sw: SQ }[qMode()]);
// The editable copy of a question list.
function qarr(id) {
  if (id === "pulse") {
    if (!S.qp) S.qp = QP().slice();
    return S.qp;
  }
  if (!S.qs) S.qs = QS().slice();
  return S.qs;
}
// Reset the answers after the questions changed.
function fixA(id) {
  if (id === "pulse") S.pulse = Array(QP().length).fill(null);
  else S.scr.a = Array(QS().length).fill(null);
}
// Finished checks start fresh (10.11).
// Screening: a new empty screening (no ticker, no answers).
// A passed or rejected screening clears when you leave the tab (js/06 view()).
function scrNew() {
  S.scr = { t: "", a: Array(QS().length).fill(null), d: "" };
}
// A screening left from an earlier day (unfinished, or saved before 10.11) starts fresh.
function scrDay() {
  const s = S.scr;
  if (!s || (!s.t && !s.a.some(x => x)) || s.d === dkey(new Date())) return false;
  scrNew();
  return true;
}
// Screening is done: every question has an answer.
const scrDone = () => S.scr.a.every(x => x);
// Daily pulse: the answers are for one day. On a new day they clear.
function pulseDay() {
  if (!S.pd || S.pd === dkey(new Date())) return false;
  S.pulse = Array(QP().length).fill(null);
  S.pd = "";
  return true;
}
// The tab shown last time view() ran, to see when the user leaves the screening.
let scrFrom = null;
// HTML of a Yes/No question list, with its edit mode.
function qblock(key) {
  const P = key === "pulse",
    qs = P ? QP() : QS(),
    arr = P ? S.pulse : S.scr.a;
  if (edq !== key)
    return (
      yn(arr, qs, key) +
      `<p><button class="gh sm" data-a="eq" data-id="${key}">Edit questions</button></p>`
    );
  return (
    qs
      .map(
        (q, i) =>
          `<div class="row"><span class="mut">${i + 1}</span><input data-k="qe" data-id="${key}" data-i="${i}" maxlength="200" value="${esc(q)}" aria-label="Question ${i + 1}"><button class="gh sm" data-a="qd" data-id="${key}" data-i="${i}">Delete</button></div>`
      )
      .join("") +
    `<p><button class="gh sm" data-a="qa" data-id="${key}">Add question</button> <button class="gh sm" data-a="qr" data-id="${key}">Reset to default</button> <button class="gh sm" data-a="qx">Done</button></p>`
  );
}
// UI state: the open tab and a few open/closed panels.
let setOpen = true,
  tab = "str",
  ref = null,
  openN = null,
  tmr = null;
// The tabs, in order.
const T = [
  ["str", "Strategy"],
  ["pulse", "1. Daily pulse"],
  ["scr", "2. Stock screening"],
  ["calc", "3. Risk calculator"],
  ["jr", "4. Trade journal"],
  ["dash", "5. Dashboard"],
  ["mon", "6. Monthly report"],
  ["wl", "7. Watchlist"]
];
// Save the state (to the cloud when logged in).
function save() {
  if (U && cloudReady) return cloudSave();
  if (FB) {
    $("sv").textContent = "Log in to save your journal";
    return;
  }
  try {
    localStorage.setItem("tj_v1", JSON.stringify(S));
    $("sv").textContent = "Saved on this device";
  } catch (e) {
    $("sv").textContent = "Could not save here";
  }
}
// Input value to number (empty = null).
const num = v => (v === "" || v == null ? null : Number(v));
// Partial sales (26.11, js/18n): t.ps = [{ n: shares, p: price, d: date }], sold before the end.
// Shares sold in parts, shares still held, and the $ result of the parts.
const psN = t => (t.ps || []).reduce((a, x) => a + x.n, 0),
  rem = t => Math.max(0, t.sh - psN(t)),
  psP = t => (t.ps || []).reduce((a, x) => a + (x.p - t.e) * x.n, 0) * (t.dir === "Short" ? -1 : 1);
// Profit / loss of a closed trade in $ (null while open): the parts + the rest at the exit price.
const pnl = t =>
  t.x == null ? null : psP(t) + (t.x - t.e) * rem(t) * (t.dir === "Short" ? -1 : 1);
// Money at risk: distance to stop x shares.
const risk = t => (t.s == null ? null : Math.abs(t.e - t.s) * t.sh);
// Reward / risk ratio.
const rr = t => (t.s == null || t.tg == null ? null : Math.abs(t.tg - t.e) / Math.abs(t.e - t.s));
// Result in R (P&L divided by the risk).
const aR = t => {
  const p = pnl(t),
    r = risk(t);
  return p == null || !r ? null : p / r;
};
// R for the Trade journal rows: closed trades, and open trades at the live price.
const aRL = t => {
  const p = tPL(t),
    r = risk(t);
  return p == null || !r ? null : p / r;
};
// R cell text: "–" without a stop (no risk to measure), live R for open trades.
const rCell = t => {
  if (!risk(t)) return t.s == null ? '<span class="nstag">No stop</span>' : "–";
  const R = aRL(t);
  return R == null
    ? "–"
    : R.toFixed(2) + "R" + (t.x == null ? ' <small class="mut">live</small>' : "");
};
// HTML rows of Yes/No buttons for a question list.
function yn(arr, qs, key) {
  return qs
    .map(
      (q, i) =>
        `<div class="row"><span class="mut">${i + 1}</span><span id="q${key}${i}">${esc(q)}</span><select aria-labelledby="q${key}${i}" data-k="${key}" data-i="${i}"><option value="">Choose</option><option${arr[i] === "Yes" ? " selected" : ""}>Yes</option><option${arr[i] === "No" ? " selected" : ""}>No</option></select></div>`
    )
    .join("");
}
// The pass / stop message under a question list.
function gate(arr, msgOk, msgNo, n) {
  const no = arr.filter(x => x === "No").length,
    a = arr.filter(x => x).length;
  return a < n
    ? `<div class="status wait">Answer all ${n} questions (${a} answered)</div>`
    : no
      ? `<div class="status no">${msgNo} (${no} “No”)</div>`
      : `<div class="status ok">${msgOk}</div>`;
}
// All pulse / screening answers are Yes.
const pulseOK = () => S.pulse.every(x => x === "Yes"),
  scrOK = () => S.scr.a.every(x => x === "Yes");
// Account math: realized P&L, account size, invested, long-term, free cash.
// Realized: closed trades, and the parts already sold of open trades.
const realz = () => S.trades.reduce((a, t) => a + (t.x != null ? pnl(t) : psP(t)), 0),
  acct = () => S.set.pf + realz(),
  cost = t => t.e * t.sh,
  inv = () => S.trades.reduce((a, t) => a + (t.x == null ? t.e * rem(t) : 0), 0),
  ltInvC = () => (S.lt && Array.isArray(S.lt.h) && S.lt.h.length ? ltTot().inv : 0),
  cash = () => acct() - inv() - ltInvC();
// The risk calculator (position size from account, risk and stop).
function calc() {
  const A = acct(),
    c = S.calc,
    e = num(c.e),
    s = num(c.s),
    tg = num(c.tg),
    p = S.set;
  if (!e || !s || !tg) return null;
  const L = c.dir === "Long",
    valid = L ? s < e && tg > e : s > e && tg < e,
    rps = Math.abs(e - s),
    pps = Math.abs(tg - e),
    amt = num(c.amt),
    shn = num(c.shs),
    mode = shn > 0 ? "shares" : amt > 0 ? "amount" : "alloc",
    sh = Math.round(mode === "shares" ? shn : mode === "amount" ? amt / e : (A * p.al) / e),
    cst = sh * e,
    rk = sh * rps,
    R = rps ? pps / rps : 0;
  return {
    mode,
    valid,
    rps,
    pps,
    sh,
    cost: cst,
    pct: cst / A,
    cashAfter: cash() - cst,
    rk,
    rkp: rk / A,
    R,
    prof: sh * pps,
    ok: valid && sh > 0 && R >= p.rr && rk <= A * p.mr,
    e,
    s,
    tg
  };
}
// Live price of a trade's ticker, if loaded.
const lp = t => (S.px && S.px[t.t] != null ? S.px[t.t] : null);
// Price for a watchlist row (live, or the one typed by hand).
const wp = w => (S.px && S.px[w.t] != null ? S.px[w.t] : num(w.p));
// SMA150 for a watchlist row (feature off).
const sm = w => (S.sma && S.sma[w.t] != null ? S.sma[w.t] : num(w.m));
// Is the US market open now (New York time).
const mktOpen = () => {
  try {
    const f = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        hour: "numeric",
        minute: "numeric",
        hour12: false
      }).formatToParts(new Date()),
      g = k => (f.find(p => p.type === k) || {}).value,
      x = (+g("hour") % 24) * 60 + +g("minute");
    return !["Sat", "Sun"].includes(g("weekday")) && x >= 570 && x < 960;
  } catch (e) {
    return false;
  }
};
// A trade's whole result for the screen: closed = P&L; open = parts sold + the rest at the live price.
const tPL = t => {
  if (t.x != null) return pnl(t);
  const f = fl(t),
    p = psP(t);
  return f == null ? (p ? p : null) : f + p;
};
// Open P&L of an open trade at the live price.
const fl = t => {
  const n = lp(t);
  return t.x != null || n == null ? null : (n - t.e) * rem(t) * (t.dir === "Short" ? -1 : 1);
};
// Small CSV parser (quotes supported).
function csv(s) {
  const r = [];
  let a = [],
    f = "",
    q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      a.push(f);
      f = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      a.push(f);
      r.push(a);
      a = [];
      f = "";
    } else f += c;
  }
  a.push(f);
  r.push(a);
  return r;
}
// Exit reasons.
const RSL = ["Target Hit", "Stop Hit", "BE (Breakeven)", "Manual Exit"];
// Normalize an exit reason typed in any form.
const rsN = v => {
  const k = String(v || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return k.startsWith("target")
    ? RSL[0]
    : k.startsWith("stop")
      ? RSL[1]
      : k.startsWith("be")
        ? RSL[2]
        : k.startsWith("manual")
          ? RSL[3]
          : "";
};
// Signed money text and signed percent text.
const sgn = v => (v > 0 ? "+" : "") + $f(v, 2),
  spc = (v, b) => (b > 0 ? (v > 0 ? "+" : "") + ((v / b) * 100).toFixed(2) + "%" : "–");
// Tooltip text for a chart point.
function tipT(nm, v, b, hi, lo) {
  const he = LANG === "he";
  return (
    nm +
    " | " +
    (he ? "רווח/הפסד: " : "P&L: ") +
    sgn(v) +
    " (" +
    spc(v, b) +
    ")" +
    (hi == null
      ? ""
      : " | " +
        (he ? "שיא בחודש: " : "Best point: ") +
        sgn(hi) +
        (he ? " שפל: " : " Worst point: ") +
        sgn(lo)) +
    (he
      ? " | באחוזים מערך החשבון בתחילת התקופה (" + $f(b, 0) + ")"
      : " | % of account value at start (" + $f(b, 0) + ")")
  );
}
// Chart type: line or candles (saved on this device).
var CT = (() => {
  try {
    const v = localStorage.getItem("tj_chart");
    return v === "c" || v === "m" ? v : "l";
  } catch (e) {
    return "l";
  }
})();
// Check and repair loaded data. Every field is limited to a safe type and size.
// { "2026-11-26": 10473.5 } kept for days: valid dates, numbers above 0, the newest 1500.
const dmap = (o, max) =>
  Object.fromEntries(
    Object.entries(o && typeof o === "object" ? o : {})
      .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && +v > 0 && +v < max)
      .sort()
      .slice(-1500)
      .map(([k, v]) => [k, +v])
  );
function clean(d) {
  d = d && typeof d === "object" ? d : {};
  const n = v => {
      v = parseFloat(v);
      return isFinite(v) ? v : null;
    },
    t = (v, m = 2000) => String(v ?? "").slice(0, m),
    yn = (a, i) => (a && ["Yes", "No"].includes(a[i]) ? a[i] : null),
    dr = v => (v === "Short" ? "Short" : "Long");
  const qa = v => {
      const r = Array.isArray(v)
        ? v
            .slice(0, 30)
            .map(x => t(x, 200))
            .filter(x => x.trim())
        : [];
      return r.length ? r : null;
    },
    q1 = qa(d.qp),
    q2 = qa(d.qs);
  const o = {
    set: {
      pf: n(d.set?.pf) || 10000,
      al: n(d.set?.al) ?? 0.1,
      mr: n(d.set?.mr) ?? 0.01,
      rr: n(d.set?.rr) ?? 2,
      // Daily limits (js/18h): max loss per day in $, max new trades per day. 0 = off.
      dml: Math.max(0, n(d.set?.dml) || 0),
      dmt: Math.max(0, Math.round(n(d.set?.dmt) || 0)),
      dmc: Math.max(0, Math.round(n(d.set?.dmc) || 0))
    },
    qp: q1,
    qs: q2,
    st: {
      type: STP[d.st?.type] ? d.st.type : "",
      style: STY[d.st?.style] ? d.st.style : "",
      tools: Array.isArray(d.st?.tools)
        ? d.st.tools.filter(k => TL[k] || TLX.day[k] || TLX.swing[k]).slice(0, 40)
        : [],
      custom: Array.isArray(d.st?.custom)
        ? d.st.custom
            .map(c => ({ n: t(c?.n, 30).trim(), q: t(c?.q, 200).trim() }))
            .filter(c => c.n && c.q)
            .slice(0, 10)
        : []
    },
    g: Array.isArray(d.g) ? d.g.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(String(x))).slice(-400) : [],
    bd: Array.isArray(d.bd) ? d.bd.map(x => t(x, 20)).slice(0, 30) : null,
    pulse: Array.from({ length: (q1 || PQ).length }, (_, i) => yn(d.pulse, i)),
    pd: /^\d{4}-\d{2}-\d{2}$/.test(String(d.pd || "")) ? d.pd : "",
    // Account value and SPY by day, weekly notes (js/18o).
    eq: dmap(d.eq, 1e12),
    eqs: dmap(d.eqs, 1e7),
    wr: Object.fromEntries(
      Object.entries(d.wr && typeof d.wr === "object" ? d.wr : {})
        .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === "object")
        .slice(-200)
        .map(([k, v]) => [
          k,
          Object.fromEntries(
            ["w", "n", "r"]
              .filter(x => typeof v[x] === "string" && v[x])
              .map(x => [x, v[x].slice(0, 500)])
          )
        ])
    ),
    // Deposits, withdrawals and currency (js/18k): home currency, sync, rows.
    ...(d.fx && typeof d.fx === "object"
      ? {
          fx: {
            cur: /^[A-Z]{3}$/.test(d.fx.cur) ? d.fx.cur : "ILS",
            sync: d.fx.sync !== false,
            d: (Array.isArray(d.fx.d) ? d.fx.d : [])
              .filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && +r.a > 0)
              .slice(0, 500)
              .map(r => ({
                id: t(r.id, 20) || "x" + Math.random().toString(36).slice(2, 9),
                d: r.d,
                k: r.k === "w" ? "w" : "d",
                a: Math.min(+r.a, 1e12),
                r: +r.r > 0 ? +r.r : null,
                m: !!r.m && +r.r > 0,
                c: /^[A-Z]{3}$/.test(r.c) ? r.c : ""
              }))
          }
        }
      : {}),
    // Monthly report (js/18g): what I learned per month, and open-trade prices on the month's first visit.
    mbl: Object.fromEntries(
      Object.entries(d.mbl && typeof d.mbl === "object" ? d.mbl : {})
        .filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && typeof v === "string")
        .slice(-120)
        .map(([k, v]) => [k, v.slice(0, 2000)])
    ),
    mps: Object.fromEntries(
      Object.entries(d.mps && typeof d.mps === "object" ? d.mps : {})
        .filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && v && typeof v.p === "object")
        .slice(-24)
        .map(([k, v]) => [
          k,
          {
            d: /^\d{4}-\d{2}-\d{2}$/.test(String(v.d)) ? v.d : "",
            p: Object.fromEntries(
              Object.entries(v.p)
                .filter(([t, x]) => /^[A-Z0-9.\-]{1,10}$/.test(t) && +x > 0)
                .slice(0, 200)
                .map(([t, x]) => [t, +x])
            ),
            // e: the last prices seen in that month (js/18g). Missing in data from before 15.11.
            ...(v.e && typeof v.e === "object"
              ? {
                  e: Object.fromEntries(
                    Object.entries(v.e)
                      .filter(([t, x]) => /^[A-Z0-9.\-]{1,10}$/.test(t) && +x > 0)
                      .slice(0, 200)
                      .map(([t, x]) => [t, +x])
                  )
                }
              : {})
          }
        ])
    ),
    scr: {
      t: t(d.scr?.t, 10).toUpperCase(),
      a: Array.from({ length: (q2 || SQ).length }, (_, i) => yn(d.scr?.a, i)),
      d: /^\d{4}-\d{2}-\d{2}$/.test(String(d.scr?.d || "")) ? d.scr.d : ""
    },
    calc: {
      t: t(d.calc?.t, 10).toUpperCase(),
      dir: dr(d.calc?.dir),
      e: t(n(d.calc?.e) ?? "", 20),
      s: t(n(d.calc?.s) ?? "", 20),
      tg: t(n(d.calc?.tg) ?? "", 20),
      th: t(d.calc?.th, 2000),
      amt: t(n(d.calc?.amt) ?? "", 20),
      shs: t(n(d.calc?.shs) ?? "", 20),
      ok: t(d.calc?.ok, 10).toUpperCase()
    },
    trades: (Array.isArray(d.trades) ? d.trades : [])
      .slice(0, 5000)
      .map((x, i) => ({
        id: /^[\w-]{1,40}$/.test(x?.id) ? x.id : "t" + Date.now() + i,
        d: /^\d{4}-\d{2}-\d{2}$/.test(x?.d) ? x.d : "1970-01-01",
        t: t(x?.t, 10).toUpperCase(),
        dir: dr(x?.dir),
        e: n(x?.e),
        s: n(x?.s),
        tg: n(x?.tg),
        sh: n(x?.sh),
        x: n(x?.x),
        xd: /^\d{4}-\d{2}-\d{2}$/.test(x?.xd) ? x.xd : "",
        rs: rsN(x?.rs),
        m: n(x?.m),
        th: t(x?.th),
        ls: t(x?.ls),
        xr: t(x?.xr),
        rk: x?.rk === "y" || x?.rk === "n" ? x.rk : "",
        // Day trader tools (15.11, js/18j): entry/exit time and mistake tags.
        tm: /^\d{2}:\d{2}$/.test(x?.tm) ? x.tm : "",
        xt: /^\d{2}:\d{2}$/.test(x?.xt) ? x.xt : "",
        mk: Array.isArray(x?.mk) ? x.mk.filter(v => /^[a-z]{1,10}$/.test(v)).slice(0, 10) : [],
        // Partial sales (js/18n): shares, price, date. Never more shares than the trade has.
        ps: (Array.isArray(x?.ps) ? x.ps : [])
          .filter(v => +v?.n > 0 && +v?.p > 0 && /^\d{4}-\d{2}-\d{2}$/.test(v?.d))
          .slice(0, 20)
          .map(v => ({ n: +v.n, p: +v.p, d: v.d })),
        rb: Array.isArray(x?.rb) ? x.rb.filter(v => /^[\w-]{1,40}$/.test(v)).slice(0, 10) : []
      }))
      .filter(x => x.e != null && x.sh != null),
    wl: (Array.isArray(d.wl) ? d.wl : [])
      .slice(0, 2000)
      .map(w => ({
        t: t(w?.t, 10).toUpperCase(),
        dir: dr(w?.dir),
        e: n(w?.e),
        s: n(w?.s),
        tg: n(w?.tg),
        p: n(w?.p),
        m: n(w?.m),
        // Why I'm watching (14.11): the user's own reason, e.g. for investors without a stop.
        y: t(w?.y, 200)
      }))
      .filter(w => w.t),
    prof: Array.isArray(d.prof)
      ? [...new Set(d.prof.filter(p => PRN[p]))]
      : STP[d.st?.type]
        ? [d.st.type]
        : [],
    rules: (Array.isArray(d.rules) ? d.rules : [])
      .slice(0, 10)
      .map((r, i) => ({
        id: /^[\w-]{1,40}$/.test(r?.id) ? r.id : "r" + Date.now() + i,
        t: t(r?.t, 200).trim()
      }))
      .filter(r => r.t),
    lt: ltClean(d.lt),
    // Weekly scanner: the user's own conditions and sort (js/18e-scanner.js).
    scan: (() => {
      const s = d.scan && typeof d.scan === "object" ? d.scan : {};
      return {
        c: (Array.isArray(s.c) ? s.c : [])
          .slice(0, 20)
          .map(x => ({ f: t(x?.f, 20), op: t(x?.op, 2), v: t(x?.v, 400) })),
        sk: t(s.sk, 20),
        sd: s.sd === -1 ? -1 : 1
      };
    })(),
    px: {},
    pxT: {},
    sma: {},
    smaT: {}
  };
  if (d.px && typeof d.px === "object")
    for (const k of Object.keys(d.px))
      if (/^[A-Z0-9.\-]{1,10}$/.test(k) && n(d.px[k]) != null) o.px[k] = n(d.px[k]);
  for (const [nm, mp] of [
    ["sma", d.sma],
    ["smaT", d.smaT]
  ])
    if (mp && typeof mp === "object")
      for (const k of Object.keys(mp))
        if (/^[A-Z0-9.\-]{1,10}$/.test(k) && n(mp[k]) != null) o[nm][k] = n(mp[k]);
  if (typeof d.key === "string" && /^[\w-]{10,80}$/.test(d.key)) o.key = d.key;
  if (typeof d.td === "string" && /^[\w-]{10,80}$/.test(d.td)) o.td = d.td;
  return o;
}
