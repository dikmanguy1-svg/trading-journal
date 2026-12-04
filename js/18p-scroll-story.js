/*
 * 18p-scroll-story.js — part of the TradeInk app script.
 *
 * The landing page's scroll story (4.12), Apple / ScrollCraft style but drawn live in code
 * (no pictures, light on phones). One pinned stage; scrolling plays three acts on a canvas:
 *   1. One trade, start to finish: candles draw in, entry / stop / target lines, the price walks
 *      to the target, "+2.0R".
 *   2. The account grows: that trade becomes one step of an account curve, the balance counts up,
 *      and a dashed "without a stop" line falls away below it.
 *   3. From one trader to the whole desk: the account card shrinks into a tile and becomes
 *      twelve traders on a team lead screen.
 * The words beside the canvas change with each act. Reduced motion: each act's last picture.
 * js/17 puts lsStory() into the landing page; css/15-landing-new.css styles it (".lx...").
 * All numbers are an illustration, and the page says so.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// A fixed, made-up price path (the same on every visit).
const LX = (() => {
  let s = 7;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280,
    raw = [176];
  for (let i = 1; i < 64; i++) raw.push(raw[i - 1] + (rnd() - 0.5) * 2.6 + (i < 30 ? 0.05 : 0.9));
  // Stretch the path so it sits at the entry ($180) on candle 30 and reaches the target ($197) at the end.
  const k = (197 - 180) / (raw[61] - raw[30]),
    path = raw.map((v, i) => (i <= 30 ? v - raw[30] + 180 : 180 + (v - raw[30]) * k)),
    c = path.map((cl, i) => {
      const o = i ? path[i - 1] : cl - 0.4;
      return { o, c: cl, h: Math.max(o, cl) + rnd() * 1.4, l: Math.min(o, cl) - rnd() * 1.4 };
    });
  // Account curve after 40 trades with stops (small losses), ending at $14,920.
  const eq = [10000];
  for (let i = 1; i <= 40; i++)
    eq.push(eq[i - 1] + (rnd() < 0.56 ? 170 + rnd() * 150 : -(90 + rnd() * 40)));
  const ke = 4920 / (eq[40] - 10000),
    E = eq.map(v => 10000 + (v - 10000) * ke),
    // Without a stop: the same wins, but a few losses run away. Ends at $8,200.
    crash = [9, 17, 26, 33],
    N0 = E.map((v, i) => 10000 + (v - 10000) * 0.55 - crash.filter(x => x <= i).length * 1000),
    kn = -1800 / (N0[40] - 10000);
  return { c, eq: E, no: N0.map(v => 10000 + (v - 10000) * kn) };
})();
const LXC = {
  bg: "#140e0a",
  cr: "#f6ecde",
  mu: "#b9a38a",
  go: "#e3a857",
  up: "#9ad7a8",
  dn: "#f2806e",
  ln: "rgba(246,236,222,0.12)"
};

function lsStory() {
  return `<section class="lx" id="lsx" aria-labelledby="lxh"><h2 class="vh" id="lxh">One trade, one account, one desk</h2><div class="lxs">
<div class="lxw"><canvas id="lxc" role="img" aria-label="${esc(tr("Illustration: a trade with entry, stop and target; an account curve with and without stops; a team lead screen with twelve traders."))}"></canvas><p class="lxn mut sm">Illustration, not real results.</p></div>
<div class="lxt"><ol class="lxdots" aria-hidden="true"><li class="on"></li><li></li><li></li></ol>
<div class="lxa on" data-a="0"><p class="lxk">01 · One trade</p><h3>Start to finish, on paper first.</h3><p>Entry, stop and target before you buy. Size from your risk. No stop, no save.</p></div>
<div class="lxa" data-a="1"><p class="lxk">02 · Your account</p><h3>Discipline compounds.</h3><p>Every trade adds up. See your account with your rules, and what it looks like without a stop.</p></div>
<div class="lxa" data-a="2"><p class="lxk">03 · The whole desk</p><h3>From one trader to the whole desk.</h3><p>The same journal for every trader. One screen for the team lead: risk, stops and rules.</p></div>
</div></div></section>`;
}

// Drawing helpers.
const lxCl = x => Math.max(0, Math.min(1, x)),
  lxE = x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  lxL = (a, b, t) => a + (b - a) * t;
function lxRR(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
const lxMoney = v => "$" + Math.round(v).toLocaleString("en-US");

// Act 1: the trade, inside the box (x, y, w, h). p: 0..1.
function lxTrade(g, x, y, w, h, p, a) {
  const C = LX.c,
    n = Math.max(2, Math.round(lxL(22, 62, lxE(lxCl(p / 0.95))))),
    lo = 166,
    hi = 200,
    Y = v => y + h - ((v - lo) / (hi - lo)) * h,
    cw = w / 64;
  g.globalAlpha = a;
  // Entry, stop and target lines.
  const lines = [
    [180, LXC.cr, "Entry", 0.18],
    [172, LXC.dn, "Stop", 0.28],
    [196, LXC.go, "Target", 0.38]
  ];
  g.font = "600 12px Heebo, Figtree, sans-serif";
  lines.forEach(([v, col, lab, t0]) => {
    const k = lxCl((p - t0) / 0.1);
    if (!k) return;
    g.globalAlpha = a * k;
    g.strokeStyle = col;
    g.setLineDash([6, 6]);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x + cw * 28, Y(v));
    g.lineTo(x + cw * 28 + (w - cw * 28) * k, Y(v));
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = col;
    g.fillText(tr(lab) + " $" + v, x + cw * 28 + 6, Y(v) - 6);
  });
  g.globalAlpha = a;
  // Candles.
  for (let i = 0; i < n; i++) {
    const k = C[i],
      up = k.c >= k.o,
      cx = x + i * cw + cw / 2;
    g.strokeStyle = g.fillStyle = up ? LXC.up : LXC.dn;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(cx, Y(k.h));
    g.lineTo(cx, Y(k.l));
    g.stroke();
    const t = Math.min(Y(k.o), Y(k.c));
    g.fillRect(cx - cw * 0.32, t, cw * 0.64, Math.max(2, Math.abs(Y(k.o) - Y(k.c))));
  }
  // The result.
  const r = lxCl((p - 0.86) / 0.1);
  if (r) {
    g.globalAlpha = a * r;
    const bx = x + w - 150,
      by = Y(196) - 64;
    g.fillStyle = LXC.go;
    lxRR(g, bx, by, 138, 44, 22);
    g.fill();
    g.fillStyle = LXC.bg;
    g.font = "800 20px Heebo, Figtree, sans-serif";
    g.fillText("+2.0R", bx + 18, by + 29);
    g.font = "600 12px Heebo, Figtree, sans-serif";
    g.fillText("✓", bx + 108, by + 27);
  }
  g.globalAlpha = 1;
}

// Act 2: the account curve (with and without stops) and the balance.
function lxCurve(g, x, y, w, h, p, a) {
  const E = LX.eq,
    N = LX.no,
    lo = 7400,
    hi = 15200,
    Y = v => y + h - ((v - lo) / (hi - lo)) * h,
    X = i => x + (i / 40) * w,
    m = lxL(1, 40, lxE(lxCl(p / 0.85)));
  g.globalAlpha = a;
  // Grid.
  g.strokeStyle = LXC.ln;
  g.lineWidth = 1;
  for (let v = 8000; v <= 15000; v += 1000) {
    g.beginPath();
    g.moveTo(x, Y(v));
    g.lineTo(x + w, Y(v));
    g.stroke();
  }
  const path = (arr, col, dash, wd) => {
    g.strokeStyle = col;
    g.lineWidth = wd;
    g.setLineDash(dash);
    g.beginPath();
    for (let i = 0; i <= Math.floor(m); i++) (i ? g.lineTo : g.moveTo).call(g, X(i), Y(arr[i]));
    const f = m - Math.floor(m),
      j = Math.floor(m);
    if (j < 40) g.lineTo(X(j + f), Y(lxL(arr[j], arr[j + 1], f)));
    g.stroke();
    g.setLineDash([]);
  };
  // Without a stop: appears after a moment, falls away.
  const k2 = lxCl((p - 0.25) / 0.2);
  if (k2) {
    g.globalAlpha = a * k2 * 0.9;
    path(N, LXC.dn, [5, 6], 2);
  }
  g.globalAlpha = a;
  // Glow + line with stops.
  g.shadowColor = "rgba(227,168,87,0.55)";
  g.shadowBlur = 16;
  path(E, LXC.go, [], 3);
  g.shadowBlur = 0;
  // Balance.
  const j = Math.min(40, Math.floor(m)),
    bal = lxL(E[j], E[Math.min(40, j + 1)], m - j);
  g.fillStyle = LXC.mu;
  g.font = "600 13px Heebo, Figtree, sans-serif";
  g.fillText(tr("Account balance"), x, y - 44);
  g.fillStyle = LXC.cr;
  g.font = "400 40px 'Young Serif', Georgia, serif";
  g.fillText(lxMoney(bal), x, y - 6);
  // Labels at the ends.
  const e = lxCl((p - 0.8) / 0.15);
  if (e) {
    g.globalAlpha = a * e;
    g.font = "700 13px Heebo, Figtree, sans-serif";
    g.fillStyle = LXC.go;
    g.fillText(tr("With a stop") + " " + lxMoney(E[40]), X(40) - 170, Y(E[40]) - 12);
    g.fillStyle = LXC.dn;
    g.fillText(tr("Without a stop") + " " + lxMoney(N[40]), X(40) - 170, Y(N[40]) + 22);
  }
  g.globalAlpha = 1;
}

// Act 3: twelve traders on a team lead screen. q: 0..1.
function lxDesk(g, x, y, w, h, q) {
  // A phone shows six traders in two columns, a computer twelve in four.
  const sm = w < 460,
    cnt = sm ? 6 : 12,
    cols = sm ? 2 : w > 560 ? 4 : 3,
    rows = Math.ceil(cnt / cols),
    gap = 12,
    tw = (w - gap * (cols - 1)) / cols,
    th = Math.min(118, (h - 56 - gap * (rows - 1)) / rows),
    names = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"],
    bad = { 1: 1, 6: 1 };
  // Header.
  const hd = lxCl((q - 0.55) / 0.2);
  if (hd) {
    g.globalAlpha = hd;
    g.fillStyle = LXC.cr;
    g.font = "700 16px Heebo, Figtree, sans-serif";
    g.fillText(
      sm
        ? "12 " + tr("traders") + " · 96% " + tr("with a stop")
        : tr("Desk") +
            " · 12 " +
            tr("traders") +
            " · 96% " +
            tr("with a stop") +
            " · 2 " +
            tr("risk alerts"),
      x,
      y + 18
    );
  }
  for (let i = 0; i < cnt; i++) {
    const k = lxE(lxCl((q - 0.05 - i * 0.035) / 0.3));
    if (!k) continue;
    const c = i % cols,
      r = Math.floor(i / cols),
      tx = x + c * (tw + gap),
      ty = y + 40 + r * (th + gap) + (1 - k) * 18;
    g.globalAlpha = k;
    g.fillStyle = "rgba(255,236,210,0.06)";
    lxRR(g, tx, ty, tw, th, 14);
    g.fill();
    g.strokeStyle = bad[i] ? "rgba(242,128,110,0.7)" : LXC.ln;
    g.lineWidth = bad[i] ? 1.6 : 1;
    g.stroke();
    g.fillStyle = LXC.mu;
    g.font = "600 12px Heebo, Figtree, sans-serif";
    g.fillText(tr("Trader") + " " + names[i], tx + 12, ty + 20);
    // Mini curve.
    g.strokeStyle = bad[i] ? LXC.dn : LXC.go;
    g.lineWidth = 2;
    g.beginPath();
    for (let j = 0; j <= 10; j++) {
      const v = (bad[i] ? LX.no : LX.eq)[(j * 4 + i) % 41],
        px = tx + 12 + (j / 10) * (tw - 24),
        py = ty + th - 16 - ((v - 7400) / 7800) * (th - 46);
      (j ? g.lineTo : g.moveTo).call(g, px, py);
    }
    g.stroke();
    g.fillStyle = bad[i] ? LXC.dn : LXC.up;
    g.font = "700 11px Heebo, Figtree, sans-serif";
    g.textAlign = "right";
    g.fillText(bad[i] ? tr("No stop") + " ×3" : tr("Stop") + " 100%", tx + tw - 12, ty + 38);
    g.textAlign = "left";
  }
  g.globalAlpha = 1;
}

let LXP = -1;
// Draw the canvas for the scroll position.
function lxDraw() {
  const sec = $("lsx"),
    cv = $("lxc");
  if (!sec || !cv) return;
  const rm = lsRM(),
    r = sec.getBoundingClientRect(),
    run = Math.max(1, sec.offsetHeight - innerHeight),
    p = rm ? 1 : lxCl(-r.top / run);
  const W = cv.clientWidth,
    H = cv.clientHeight,
    d = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    LXP = -1;
  }
  const pr = Math.round(p * 1000) / 1000;
  if (pr === LXP) return;
  LXP = pr;
  const g = cv.getContext("2d");
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, W, H);
  g.textAlign = "left";
  const pad = 22,
    act = p < 0.36 ? 0 : p < 0.7 ? 1 : 2;
  // Text beside the canvas.
  sec.querySelectorAll(".lxa").forEach(e => e.classList.toggle("on", +e.dataset.a === act));
  sec.querySelectorAll(".lxdots li").forEach((e, i) => e.classList.toggle("on", i === act));
  if (rm) {
    // Reduced motion: the last picture of each act, one after the other is too much: show the desk.
    lxDesk(g, pad, pad, W - pad * 2, H - pad * 2, 1);
    return;
  }
  const p1 = lxCl(p / 0.36),
    p2 = lxCl((p - 0.3) / 0.4),
    p3 = lxCl((p - 0.66) / 0.34);
  // Act 1 fades and shrinks away as act 2 comes in.
  if (p < 0.42) {
    const a = 1 - lxCl((p - 0.33) / 0.09);
    lxTrade(g, pad, pad + 30, W - pad * 2, H - pad * 2 - 40, p1, a);
  }
  // Act 2, then it shrinks into the first tile of the desk.
  if (p >= 0.3 && p < 0.86) {
    const a = lxCl((p - 0.3) / 0.06) * (1 - lxCl((p - 0.72) / 0.07)),
      s = 1 - lxE(lxCl((p - 0.7) / 0.14)) * 0.6;
    g.save();
    g.translate(pad, pad);
    g.scale(s, s);
    lxCurve(g, 0, 60, (W - pad * 2) / 1, H - pad * 2 - 80, p2, a);
    g.restore();
  }
  if (p >= 0.7) lxDesk(g, pad, pad, W - pad * 2, H - pad * 2, p3);
}
addEventListener("scroll", () => requestAnimationFrame(lxDraw), { passive: true });
addEventListener("resize", () => {
  LXP = -1;
  lxDraw();
});
// The landing page is drawn by view(); draw the canvas once it is there.
let LXCV = null;
new MutationObserver(() => {
  const c = $("lxc");
  if (c && c !== LXCV) {
    LXCV = c;
    LXP = -1;
    requestAnimationFrame(lxDraw);
  }
}).observe(document.documentElement, { childList: true, subtree: true });
