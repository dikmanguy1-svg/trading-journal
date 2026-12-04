/*
 * 18r-device-reveal.js — part of the TradeInk app script.
 *
 * The landing page's opening (5.12), like an Apple product page: a laptop with TradeInk on its
 * screen opens, turns and moves as you scroll, the screen changes, and a phone slides in.
 * Everything is real page markup drawn by the browser (sharp at any size, no pictures):
 *   0. The lid opens on the dashboard: "Write it down. Own the trade." + the buttons.
 *   1. The screen moves in close on a new trade: entry, stop, target, size from risk.
 *   2. Back to the dashboard: the balance counts up, the phone slides in with the journal.
 *   3. The laptop turns: the team lead screen, twelve traders, two without a stop.
 * The words reuse the ".lcx" styles; the laptop and phone are ".dv..." in css/15-landing-new.css.
 * Reduced motion: the laptop open on the dashboard and the words one under the other.
 * All numbers are an illustration, and the page says so.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// A small, made-up candle chart for the trade screen (SVG), with entry / stop / target.
function dvChart() {
  let s = 5,
    p = 176;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280,
    W = 520,
    H = 230,
    Y = v => H - ((v - 166) / 34) * H,
    out = [];
  for (let i = 0; i < 40; i++) {
    const o = p,
      c = o + (rnd() - 0.48) * 2.4 + (i > 22 ? 0.55 : 0.05),
      h = Math.max(o, c) + rnd() * 1.2,
      l = Math.min(o, c) - rnd() * 1.2,
      x = 8 + i * 12.6,
      up = c >= o,
      col = up ? "#9ad7a8" : "#f2806e";
    out.push(
      `<line x1="${x + 4}" x2="${x + 4}" y1="${Y(h).toFixed(1)}" y2="${Y(l).toFixed(1)}" stroke="${col}" stroke-width="1.2"/><rect x="${x}" y="${Y(Math.max(o, c)).toFixed(1)}" width="8" height="${Math.max(2, Math.abs(Y(o) - Y(c))).toFixed(1)}" rx="1.5" fill="${col}"/>`
    );
    p = c;
  }
  const ln = (v, col, lab) =>
    `<line x1="290" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="${col}" stroke-width="1.4" stroke-dasharray="6 5"/><text x="${W - 6}" y="${Y(v) - 6}" text-anchor="end" fill="${col}" font-size="12" font-weight="700">${esc(tr(lab))} $${v}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${out.join("")}${ln(196, "#f3d197", "Target")}${ln(180, "#f6ecde", "Entry")}${ln(172, "#f2806e", "Stop")}</svg>`;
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
    ];
  return `<section class="lc dv" id="lsx" aria-labelledby="lch1"><div class="lcs dvs"><div class="dvbg" aria-hidden="true"></div>
<div class="dvstage" aria-hidden="true"><div class="dvrig" id="dvrig">
<div class="dvlap"><div class="dvlid" id="dvlid"><div class="dvscr">
<div class="dvsc on" data-v="0"><div class="dvtop"><span>S&amp;P 500 <b class="pos">+0.42%</b></span><span>NASDAQ <b class="pos">+0.61%</b></span><span>VIX <b>14.2</b></span></div><div class="dvdash"><div><small>Account balance</small><b class="dvbig" id="dvbal" data-nt>$10,920</b><div class="dvchips"><span class="pos" data-nt>+2.9% <span>this month</span></span><span><span>Stop on</span> <span data-nt>100%</span> <span>of trades</span></span></div></div><svg viewBox="0 0 480 170" preserveAspectRatio="none"><defs><linearGradient id="dvg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e3a857" stop-opacity=".35"/><stop offset="1" stop-color="#e3a857" stop-opacity="0"/></linearGradient></defs><path d="${DVLINE} L480 170 L0 170 Z" fill="url(#dvg)"/><path d="${DVLINE}" fill="none" stroke="#f3d197" stroke-width="3"/></svg><div class="dvtiles"><span><small>Win rate</small><b data-nt>58%</b></span><span><small>Average R</small><b data-nt>+0.8</b></span><span><small>Biggest drop from a high</small><b data-nt>−4.1%</b></span></div></div></div>
<div class="dvsc" data-v="1"><div class="dvnt"><div class="dvch"><b data-nt>NVDA · 1D</b>${dvChart()}</div><div class="dvside"><b>New trade</b><p><span>Entry</span><b data-nt>$180.00</b></p><p><span>Stop</span><b class="neg" data-nt>$172.00</b></p><p><span>Target</span><b data-nt>$196.00</b></p><p><span>Shares</span><b data-nt>13</b></p><p><span>Risk $</span><b data-nt>$104 · 1%</b></p><p><span>Plan R:R</span><b data-nt>2.0</b></p><span class="dvok">✓ <span>Stop is set</span></span></div></div></div>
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
<div class="lcx" data-s="2"><p class="lcn">02</p><h2>${he ? `משמעת, <em>נר אחרי נר</em>.` : `Discipline, <em>candle by candle</em>.`}</h2><p class="lcp">Your balance with open trades and long-term holdings, live. Your journal in your pocket.</p></div>
<div class="lcx" data-s="3"><p class="lcn">03</p><h2>${he ? `מסוחר אחד, <em>לשולחן שלם</em>.` : `From one trader, to <em>the whole desk</em>.`}</h2><p class="lcp">The same journal for every trader. One screen for the team lead: risk, stops and rules.</p></div>
<p class="lcm">Illustration, not real results.</p><ol class="lcd" aria-hidden="true"><li class="on"></li><li></li><li></li><li></li></ol></div></section>`;
}

// Scroll -> the laptop, its lid, the phone and the words.
const dvCl = x => Math.max(0, Math.min(1, x)),
  dvE = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  dvL = (a, b, t) => a + (b - a) * t;
// Key poses: [scroll, scale, x (vw), y (vh), rotateX, rotateY, lid angle, phone in 0..1].
const DVK = [
  [0, 0.86, 0, 8, 18, -16, -92, 0],
  [0.14, 0.92, 0, 4, 12, -14, 0, 0],
  [0.3, 1.16, 1, 0, 4, -6, 0, 0],
  [0.46, 1.16, 1, 0, 4, -6, 0, 0],
  [0.58, 0.98, 2, 2, 10, -18, 0, 1],
  [0.72, 0.98, 2, 2, 10, -18, 0, 1],
  [0.86, 1.04, 0, 1, 8, 16, 0, 0],
  [1, 1.04, 0, 1, 8, 16, 0, 0]
];
function dvPose(p) {
  let i = 0;
  while (i < DVK.length - 2 && p > DVK[i + 1][0]) i++;
  const a = DVK[i],
    b = DVK[i + 1],
    k = dvE(dvCl((p - a[0]) / (b[0] - a[0] || 1)));
  return a.map((v, j) => (j ? dvL(v, b[j], k) : p));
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
  const q = Math.round(p * 2000) / 2000;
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
  const sc = p < 0.18 ? 0 : p < 0.47 ? 1 : p < 0.74 ? 2 : 3,
    scr = sc === 1 ? 1 : sc === 3 ? 2 : 0;
  if (sec._sc !== sc) {
    sec._sc = sc;
    sec.querySelectorAll(".lcx").forEach(e => e.classList.toggle("on", +e.dataset.s === sc));
    sec.querySelectorAll(".lcd li").forEach((e, i) => e.classList.toggle("on", i === sc));
    sec.querySelectorAll(".dvsc").forEach(e => e.classList.toggle("on", +e.dataset.v === scr));
  }
  // The balance counts up in scene 2.
  const b = $("dvbal");
  if (b) {
    const k = rm ? 1 : dvCl((p - 0.47) / 0.22);
    b.textContent = "$" + Math.round(10920 + 4000 * dvE(k)).toLocaleString("en-US");
  }
}
addEventListener("scroll", () => requestAnimationFrame(dvFrame), { passive: true });
addEventListener("resize", () => {
  DVlast = -1;
  dvFrame();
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
