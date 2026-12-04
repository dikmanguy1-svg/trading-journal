/*
 * 18r-device-reveal.js — part of the TradeInk app script.
 *
 * The landing page's opening (5.12), like an Apple product page: a laptop with TradeInk on its
 * screen opens, turns and moves as you scroll, the screen changes, and a phone slides in.
 * Everything is real page markup drawn by the browser (sharp at any size, no pictures).
 * The scroll also draws: the candles appear one by one, the entry, stop and target lines stretch
 * out, the trade plays out to the target, the account line draws itself, the traders appear.
 *   0. The lid opens on the dashboard: "Write it down. Own the trade." + the buttons.
 *   1. Close on a new trade: candles, then entry / stop / target stretch out, the plan fills in.
 *   2. The trade plays out: new candles climb to the target, the trade closes at +2R.
 *   3. Back to the dashboard: the line draws, the balance counts up, the phone slides in.
 *   4. The laptop turns: the team lead screen, the traders appear one by one.
 * The words reuse the ".lcx" styles; the laptop and phone are ".dv..." in css/15-landing-new.css.
 * Reduced motion: the laptop open, everything drawn, the words one under the other.
 * All numbers are an illustration, and the page says so.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// The made-up chart: 30 candles of history, then the trade's candles up to the target.
const DVW = 520,
  DVH = 360,
  DVN = 30, // history candles; the trade starts after them
  DVX = i => 6 + i * 9.2,
  DVY = v => DVH - ((v - 166) / 34) * DVH,
  DVP = { e: 180, s: 172, t: 196 };
function dvData() {
  let s = 5,
    p = 0;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280,
    h = [];
  for (let i = 0; i < DVN; i++) {
    const c = p + (rnd() - 0.47) * 2.2 + 0.12;
    h.push([p, c, rnd(), rnd()]);
    p = c;
  }
  const sh = 179.6 - p; // the history ends just under the entry
  const out = h.map(([o, c, a, b]) => [
    o + sh,
    c + sh,
    Math.max(o, c) + sh + a * 1.1,
    Math.min(o, c) + sh - b * 1.1
  ]);
  // The trade: a small dip (the stop holds), then a climb to the target.
  let o = 179.6;
  for (let j = 0; j < 30; j++) {
    const aim = j < 4 ? 180 - j * 0.9 : 176.4 + (j - 4) * 1.25,
      c = aim + (rnd() - 0.5) * 1.2,
      hi = Math.max(o, c) + rnd() * 0.9,
      lo = Math.min(o, c) - rnd() * 0.9;
    out.push([o, c, hi, lo]);
    o = c;
    if (hi >= DVP.t) break;
  }
  return out;
}
const DVD = dvData(),
  DVF = DVD.length - DVN; // the trade's candles
function dvChart() {
  const k = DVD.map(([o, c, h, l], i) => {
      const x = DVX(i),
        col = c >= o ? "#9ad7a8" : "#f2806e";
      return `<g class="dvk"><line x1="${x + 3}" x2="${x + 3}" y1="${DVY(h).toFixed(1)}" y2="${DVY(l).toFixed(1)}" stroke="${col}" stroke-width="1.2"/><rect x="${x}" y="${DVY(Math.max(o, c)).toFixed(1)}" width="6" height="${Math.max(1.5, Math.abs(DVY(o) - DVY(c))).toFixed(1)}" rx="1" fill="${col}"/></g>`;
    }).join(""),
    x0 = DVX(DVN) - 2,
    ln = (v, col, lab, id) =>
      `<g class="dvln" id="${id}"><line x1="${x0}" x2="${x0}" y1="${DVY(v)}" y2="${DVY(v)}" stroke="${col}" stroke-width="1.6" stroke-dasharray="6 5"/><text x="${DVW - 6}" y="${DVY(v) - 6}" text-anchor="end" fill="${col}" font-size="13" font-weight="700">${esc(tr(lab))} $${v}</text></g>`,
    zone = (a, b, col, id) =>
      `<rect class="dvz" id="${id}" x="${x0}" y="${DVY(Math.max(a, b))}" width="0" height="${DVY(Math.min(a, b)) - DVY(Math.max(a, b))}" fill="${col}"/>`,
    ex = DVX(DVD.length - 1) + 3;
  return `<svg viewBox="0 0 ${DVW} ${DVH}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${zone(DVP.e, DVP.t, "rgba(154,215,168,.13)", "dvzt")}${zone(DVP.s, DVP.e, "rgba(242,128,110,.15)", "dvzs")}${k}${ln(DVP.t, "#f3d197", "Target", "dvlt")}${ln(DVP.e, "#f6ecde", "Entry", "dvle")}${ln(DVP.s, "#f2806e", "Stop", "dvls")}<g id="dvhit" opacity="0"><circle cx="${ex}" cy="${DVY(DVP.t)}" r="6" fill="#f3d197"/><circle cx="${ex}" cy="${DVY(DVP.t)}" r="13" fill="none" stroke="#f3d197" stroke-width="1.5"/><rect x="${ex - 84}" y="${DVY(DVP.t) + 12}" width="62" height="24" rx="12" fill="#9ad7a8"/><text x="${ex - 53}" y="${DVY(DVP.t) + 29}" text-anchor="middle" fill="#120c08" font-size="13" font-weight="800">+2.0R</text></g></svg>`;
}
// The account line on the dashboard screen.
const DVLINE =
  "M0 150 L40 142 L80 146 L120 124 L160 128 L200 104 L240 108 L280 82 L320 88 L360 60 L400 66 L440 40 L480 30";

function dvHTML() {
  const he = LANG === "he",
    trd = [
      ["A", "+3.1%", "100%", 0],
      ["B", "−1.4%", "82%", 1],
      ["C", "+0.6%", "100%", 0],
      ["D", "+2.2%", "100%", 0],
      ["E", "+1.0%", "96%", 0],
      ["F", "−2.7%", "70%", 1]
    ],
    row = (lab, val, cls = "") =>
      `<p class="dvr"><span>${lab}</span><b class="${cls}" data-nt>${val}</b></p>`;
  return `<section class="lc dv" id="lsx" aria-labelledby="lch1"><div class="lcs dvs"><div class="dvbg" aria-hidden="true"></div>
<div class="dvstage" aria-hidden="true"><div class="dvrig" id="dvrig">
<div class="dvlap"><div class="dvlid" id="dvlid"><div class="dvscr">
<div class="dvsc on" data-v="0"><div class="dvtop"><span>S&amp;P 500 <b class="pos">+0.42%</b></span><span>NASDAQ <b class="pos">+0.61%</b></span><span>VIX <b>14.2</b></span></div><div class="dvdash"><div><small>Account balance</small><b class="dvbig" id="dvbal" data-nt>$10,920</b><div class="dvchips"><span class="pos" data-nt>+2.9% <span>this month</span></span><span><span>Stop on</span> <span data-nt>100%</span> <span>of trades</span></span></div></div><svg viewBox="0 0 480 170" preserveAspectRatio="none"><defs><linearGradient id="dvg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e3a857" stop-opacity=".35"/><stop offset="1" stop-color="#e3a857" stop-opacity="0"/></linearGradient></defs><path id="dvarea" d="${DVLINE} L480 170 L0 170 Z" fill="url(#dvg)"/><path id="dvline" d="${DVLINE}" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="#f3d197" stroke-width="3"/></svg><div class="dvtiles"><span><small>Win rate</small><b data-nt>58%</b></span><span><small>Average R</small><b data-nt>+0.8</b></span><span><small>Biggest drop from a high</small><b data-nt>−4.1%</b></span></div></div></div>
<div class="dvsc" data-v="1"><div class="dvnt"><div class="dvch"><b data-nt>NVDA · 1D</b>${dvChart()}</div><div class="dvside"><b>New trade</b>${row("Entry", "$180.00")}${row("Stop", "$172.00", "neg")}${row("Target", "$196.00")}${row("Shares", "13")}${row("Risk $", "$104 · 1%")}${row("Plan R:R", "2.0")}<span class="dvok" id="dvok">✓ <span>Stop is set</span></span><p class="dvr dvres" id="dvres"><span>Result</span><b class="pos" data-nt>+2.0R · +$208</b></p></div></div></div>
<div class="dvsc" data-v="2"><div class="dvteam"><b>Team lead</b><small data-nt>12 <span>traders</span> · 96% <span>with a stop</span> · 2 <span>risk alerts</span></small><div class="dvgrid">${trd.map(t => `<div class="dvtr${t[3] ? " bad" : ""}"><span><span>Trader</span> <span data-nt>${t[0]}</span></span><b class="${t[1][0] === "+" ? "pos" : "neg"}" data-nt>${t[1]}</b><small><span>Stop</span> <span data-nt>${t[2]}</span></small></div>`).join("")}</div></div></div>
</div></div><div class="dvbase"></div></div>
<div class="dvph" id="dvph"><div class="dvphs"><b>Trade journal</b>${[
    ["NVDA", "+2.0R", 1],
    ["AAPL", "+1.1R", 1],
    ["TSLA", "−1.0R", 0],
    ["MSFT", "+0.6R", 1]
  ]
    .map(
      r =>
        `<p><span data-nt>${r[0]}</span><b class="${r[2] ? "pos" : "neg"}" data-nt>${r[1]}</b></p>`
    )
    .join("")}</div></div>
</div></div>
<div class="lcx on" data-s="0"><p class="lnkick">Professional trading journal · for traders and teams</p><h1 id="lch1">${he ? `תכתוב את זה.<br>קח אחריות על <em>העסקה</em>.` : `Write it down.<br>Own the <em>trade</em>.`}</h1><p class="lcp">Every trade with its plan, risk and stop. For one trader, and for the whole desk.</p><p class="ls-btns"><button class="cta" id="lsplans" type="button">See plans</button><button class="gh" id="lgb" type="button">Start free</button><button class="gh" type="button" data-lngo="lnteam">For teams and organizations</button></p><button type="button" class="lcdown" data-lcnext aria-label="Scroll to see the story"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
<div class="lcx" data-s="1"><p class="lcn">01</p><h2>${he ? `כל עסקה, <em>מתוכננת</em>.` : `Every trade, <em>planned</em>.`}</h2><p class="lcp">Entry, stop and target before you buy. Size from your risk. No stop, no save.</p></div>
<div class="lcx" data-s="2"><p class="lcn">02</p><h2>${he ? `מהכניסה ועד היציאה, <em>הכל מתועד</em>.` : `From entry to exit, <em>on the record</em>.`}</h2><p class="lcp">Price runs to the target. The trade closes at +2R, and the journal remembers why you took it.</p></div>
<div class="lcx" data-s="3"><p class="lcn">03</p><h2>${he ? `משמעת, <em>נר אחרי נר</em>.` : `Discipline, <em>candle by candle</em>.`}</h2><p class="lcp">Your balance with open trades and long-term holdings, live. Your journal in your pocket.</p></div>
<div class="lcx" data-s="4"><p class="lcn">04</p><h2>${he ? `מסוחר אחד, <em>לשולחן שלם</em>.` : `From one trader, to <em>the whole desk</em>.`}</h2><p class="lcp">The same journal for every trader. One screen for the team lead: risk, stops and rules.</p></div>
<p class="lcm">Illustration, not real results.</p><ol class="lcd" aria-hidden="true"><li class="on"></li><li></li><li></li><li></li><li></li></ol></div></section>`;
}

// Scroll -> the laptop, its lid, the phone, the drawing and the words.
const dvCl = x => Math.max(0, Math.min(1, x)),
  dvE = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  dvL = (a, b, t) => a + (b - a) * t,
  dvK = (p, a, b) => dvCl((p - a) / (b - a)); // progress of p between a and b
// Key poses: [scroll, scale, x (vw), y (vh), rotateX, rotateY, lid angle, phone in 0..1].
const DVK = [
  [0, 0.86, 0, 8, 18, -16, -92, 0],
  [0.09, 0.92, 0, 4, 12, -14, 0, 0],
  [0.16, 1.16, 1, 0, 4, -6, 0, 0],
  [0.36, 1.2, 0, 0, 3, -3, 0, 0],
  [0.56, 1.16, 1, 0, 4, -7, 0, 0],
  [0.63, 0.98, 2, 2, 10, -18, 0, 1],
  [0.79, 0.98, 2, 2, 10, -18, 0, 1],
  [0.87, 1.04, 0, 1, 8, 16, 0, 0],
  [1, 1.04, 0, 1, 8, 16, 0, 0]
];
// Where each scene starts (scroll 0..1).
const DVS = [0, 0.13, 0.38, 0.58, 0.8];
function dvPose(p) {
  let i = 0;
  while (i < DVK.length - 2 && p > DVK[i + 1][0]) i++;
  const a = DVK[i],
    b = DVK[i + 1],
    k = dvE(dvCl((p - a[0]) / (b[0] - a[0] || 1)));
  return a.map((v, j) => (j ? dvL(v, b[j], k) : p));
}
// The drawing inside the screens, all from the scroll.
function dvDraw(sec, p, rm) {
  const D =
    sec._dv ||
    (sec._dv = {
      k: [...sec.querySelectorAll(".dvk")],
      r: [...sec.querySelectorAll(".dvside .dvr:not(.dvres)")],
      t: [...sec.querySelectorAll(".dvtr")]
    });
  const all = rm ? 1 : 0,
    x0 = DVX(DVN) - 2,
    // History candles, then the three lines one after another, then the trade's candles.
    nH = Math.round(DVN * Math.max(all, dvE(dvK(p, 0.13, 0.23)))),
    nF = Math.round(DVF * Math.max(all, dvK(p, 0.4, 0.54))),
    kE = Math.max(all, dvE(dvK(p, 0.23, 0.28))),
    kS = Math.max(all, dvE(dvK(p, 0.27, 0.32))),
    kT = Math.max(all, dvE(dvK(p, 0.31, 0.36)));
  D.k.forEach((g, i) => g.classList.toggle("on", i < (i < DVN ? nH : DVN + nF)));
  [
    ["dvle", kE],
    ["dvls", kS],
    ["dvlt", kT]
  ].forEach(([id, k]) => {
    const g = $(id);
    g.firstChild.setAttribute("x2", (x0 + (DVW - x0) * k).toFixed(1));
    g.lastChild.style.opacity = dvCl(k * 2 - 1);
  });
  $("dvzs").setAttribute("width", ((DVW - x0) * kS).toFixed(1));
  $("dvzt").setAttribute("width", ((DVW - x0) * kT).toFixed(1));
  // The plan's rows fill in with their lines: entry, stop, target, then shares / risk / R:R.
  const rk = [
    kE,
    kS,
    kT,
    Math.max(all, dvK(p, 0.34, 0.37)),
    Math.max(all, dvK(p, 0.35, 0.38)),
    Math.max(all, dvK(p, 0.36, 0.39))
  ];
  D.r.forEach((e, i) => e.classList.toggle("on", rk[i] > 0.6));
  $("dvok").classList.toggle("on", rk[5] > 0.6);
  const hit = rm || nF >= DVF;
  $("dvhit").setAttribute("opacity", hit ? 1 : 0);
  $("dvres").classList.toggle("on", hit);
  // The account line draws itself; the traders appear one by one.
  const kL = p < 0.5 ? 1 : Math.max(all, dvE(dvK(p, 0.58, 0.72)));
  $("dvline").style.strokeDashoffset = String(1 - kL);
  $("dvarea").style.opacity = String(kL);
  const kT2 = Math.max(all, dvK(p, 0.83, 0.95));
  D.t.forEach((e, i) => e.classList.toggle("on", kT2 * D.t.length > i));
}
let DVlast = -1;
function dvFrame() {
  const sec = $("lsx"),
    rig = $("dvrig");
  if (!sec || !rig) return;
  const rm = lsRM(),
    r = sec.getBoundingClientRect(),
    run = Math.max(1, sec.offsetHeight - innerHeight),
    p = rm ? 0.16 : dvCl(-r.top / run);
  const q = Math.round(p * 4000) / 4000;
  if (q === DVlast) return;
  DVlast = q;
  let [, s, x, y, rx, ry, lid, ph] = dvPose(p);
  // On a phone the laptop sits above the words: smaller, centered, a little higher.
  if (innerWidth < 760) {
    s *= 0.84;
    x = 0;
    y -= 4;
  }
  const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
  rig.style.transform = `translate(${x * rtl}vw, ${y}vh) scale(${s.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateY(${(ry * rtl).toFixed(2)}deg)`;
  $("dvlid").style.transform = `rotateX(${lid.toFixed(2)}deg)`;
  const phone = $("dvph");
  phone.style.transform = `translateZ(140px) translate(${dvL(8, 0, ph) * rtl}vw, ${dvL(45, 0, ph)}vh) rotateY(${dvL(-24, -10, ph) * rtl}deg) rotateZ(${dvL(8, 0, ph) * rtl}deg)`;
  phone.style.opacity = String(ph);
  // Words and screens.
  let sc = 0;
  while (sc < DVS.length - 1 && p >= DVS[sc + 1]) sc++;
  const scr = sc === 1 || sc === 2 ? 1 : sc === 4 ? 2 : 0;
  if (sec._sc !== sc) {
    sec._sc = sc;
    sec.querySelectorAll(".lcx").forEach(e => e.classList.toggle("on", +e.dataset.s === sc));
    sec.querySelectorAll(".lcd li").forEach((e, i) => e.classList.toggle("on", i === sc));
    sec.querySelectorAll(".dvsc").forEach(e => e.classList.toggle("on", +e.dataset.v === scr));
  }
  dvDraw(sec, p, rm);
  // The balance counts up with the line.
  const b = $("dvbal");
  if (b)
    b.textContent =
      "$" + Math.round(10920 + 4000 * dvE(rm ? 1 : dvK(p, 0.58, 0.74))).toLocaleString("en-US");
}
// One drawing per screen frame, however many scroll events come in.
let DVraf = 0,
  DVw = innerWidth;
const dvTick = () => {
  if (DVraf) return;
  DVraf = requestAnimationFrame(() => {
    DVraf = 0;
    dvFrame();
  });
};
addEventListener("scroll", dvTick, { passive: true });
// A phone's address bar changes only the height: no full redraw for that.
addEventListener("resize", () => {
  if (innerWidth !== DVw) {
    DVw = innerWidth;
    DVlast = -1;
  }
  dvTick();
});
let DVnode = null;
new MutationObserver(() => {
  const r = $("dvrig");
  if (r && r !== DVnode) {
    DVnode = r;
    DVlast = -1;
    requestAnimationFrame(dvFrame);
  }
}).observe(document.documentElement, { childList: true, subtree: true });
// The arrow under the buttons: on to the next scene.
document.addEventListener("click", e => {
  if (!(e.target.closest && e.target.closest("[data-lcnext]"))) return;
  scrollBy({ top: innerHeight * 1.1, behavior: lsRM() ? "auto" : "smooth" });
});
