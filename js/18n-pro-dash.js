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
  // The price strip: your own stocks (open trades and watchlist), last known price.
  const syms = [...new Set([...S.trades.filter(t => t.x == null).map(t => t.t), ...S.wl.map(w => w.t)])]
      .filter(t => S.px && +S.px[t] > 0)
      .slice(0, 14),
    strip = syms.length
      ? `<div class="pdt" aria-label="Your stocks"><div>${[...syms, ...syms].map(t => `<span><b>${esc(t)}</b> ${$f(+S.px[t], 2)}</span>`).join("")}</div></div>`
      : "";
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
      ? tr("No trades yet. Log your first one and I will track your discipline here.")
      : `${tr("A stop on")} ${stopPc}% ${tr("of your trades.")} ${stopPc === 100 ? tr("Keep it that way.") : tr("Set one on every trade before you enter.")}`;
  const wick = `<svg class="pdw" viewBox="0 0 64 100" aria-hidden="true" focusable="false"><path d="M32 4v14" stroke="var(--p-ac)" stroke-width="4" stroke-linecap="round"/><rect x="8" y="16" width="48" height="66" rx="20" fill="var(--p-ac)"/><circle cx="23" cy="44" r="4" fill="var(--p-acx)"/><circle cx="41" cy="44" r="4" fill="var(--p-acx)"/><path d="M22 58q10 9 20 0" stroke="var(--p-acx)" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M32 82v14" stroke="var(--p-ac)" stroke-width="4" stroke-linecap="round"/></svg>`;
  return `${strip}<div class="pdh"><div class="card pdb"><small class="pdl">${tr("Account balance")}</small><div class="pdn" data-nt>${$f(bal)}</div><div class="pdcs">${chips}</div><div class="pdch">${chart}</div>${cl.length ? "" : `<p class="mut pdnote">${tr("The line fills in after your first closed trade.")}</p>`}</div><div class="card pdk"><small class="pdl">Wick</small><div class="pdkr">${wick}<p class="pdbb">${esc(msg)}</p></div></div></div>`;
}
