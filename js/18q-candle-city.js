/*
 * 18q-candle-city.js — part of the TradeInk app script.
 *
 * The landing page's opening (5.12): "a city of candles", a full-screen 3D scene drawn live
 * on a canvas (no pictures, no library). Scrolling flies a camera through it, like the
 * scroll-driven films on Apple-style pages, and tells one story in four scenes:
 *   0. Street level between floating candles: "Write it down. Own the trade." + the buttons.
 *   1. Along your own street: every trade is a building block.
 *   2. Up above: a gold line runs over your candles and the balance counts up; one street
 *      that trades without a stop glows red and falls.
 *   3. High above: twelve streets, twelve traders, one desk.
 * The words are real text over the canvas (translated through he.js). Reduced motion: one still
 * picture and the words one under the other. All numbers are an illustration.
 * js/17 puts lcHTML() first in the landing page; css/15-landing-new.css styles it (".lc...").
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// The made-up world: rows of candles ("streets"). Row 0 is you. Built once.
const LCW = (() => {
  let s = 11;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280,
    rows = [];
  // Row kind: 0 = you (steady climb), 1 = good, 2 = no stop (choppy, falls).
  const kinds = [0, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1];
  kinds.forEach((k, r) => {
    let p = 180 + (rnd() - 0.5) * 6;
    const c = [];
    for (let i = 0; i < 64; i++) {
      const drift = k === 0 ? 0.34 : k === 1 ? 0.06 + rnd() * 0.22 : -0.22,
        vol = k === 2 ? 4.2 : 2.2,
        o = p,
        cl = o + (rnd() - 0.5) * vol + drift + (k === 2 && rnd() < 0.08 ? -6 : 0);
      c.push({ o, c: cl, h: Math.max(o, cl) + rnd() * 1.3, l: Math.min(o, cl) - rnd() * 1.3 });
      p = cl;
    }
    rows.push({ k, c });
  });
  // Floating dust for depth.
  const dust = [];
  for (let i = 0; i < 90; i++) dust.push([rnd() * 70 - 6, rnd() * 18, rnd() * 40 - 6, rnd()]);
  return { rows, dust };
})();
const LCY = v => (v - 168) * 0.28; // price -> height
const LCZ = r => r * 3.2; // row -> depth
// Camera path: [scroll, position, target].
const LCK = [
  [0, [-7, 1.5, -2.4], [22, 4.4, 15]],
  [0.27, [16, 3.2, -3.6], [40, 7, 13]],
  [0.55, [26, 15, -21], [34, 7, 2]],
  [0.8, [23, 46, -28], [23, 0, 17]],
  [1, [22, 64, -14], [22, 0, 19]]
];

function lcHTML() {
  const he = LANG === "he";
  return `<section class="lc" id="lsx" aria-labelledby="lch1"><div class="lcs"><canvas id="lcc" aria-hidden="true"></canvas><div class="lcv" aria-hidden="true"></div>
<div class="lcx on" data-s="0"><p class="lnkick">Professional trading journal · for traders and teams</p><h1 id="lch1">${he ? `תכתוב את זה.<br>קח אחריות על <em>העסקה</em>.` : `Write it down.<br>Own the <em>trade</em>.`}</h1><p class="lcp">Every trade with its plan, risk and stop. For one trader, and for the whole desk.</p><p class="ls-btns"><button class="cta" id="lsplans" type="button">See plans</button><button class="gh" id="lgb" type="button">Start free</button><button class="gh" type="button" data-lngo="lnteam">For teams and organizations</button></p><button type="button" class="lcdown" data-lcnext aria-label="Scroll to see the story"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
<div class="lcx" data-s="1"><p class="lcn">01</p><h2>${he ? `כל עסקה היא <em>אבן בניין</em>.` : `Every trade, a <em>building block</em>.`}</h2><p class="lcp">Entry, stop and target before you buy. Size from your risk. No stop, no save.</p></div>
<div class="lcx" data-s="2"><p class="lcn">02</p><h2>${he ? `משמעת, <em>נר אחרי נר</em>.` : `Discipline, <em>candle by candle</em>.`}</h2><div class="lcb"><span><small>Your account</small><b id="lcbal" data-nt>$10,000</b></span><span class="lcbn"><small>Same trades, no stops</small><b id="lcno" data-nt>$10,000</b></span></div></div>
<div class="lcx" data-s="3"><p class="lcn">03</p><h2>${he ? `מסוחר אחד, <em>לשולחן שלם</em>.` : `From one trader, to <em>the whole desk</em>.`}</h2><p class="lcp">The same journal for every trader. One screen for the team lead: risk, stops and rules.</p></div>
<p class="lcm">Illustration, not real results.</p><ol class="lcd" aria-hidden="true"><li class="on"></li><li></li><li></li><li></li></ol></div></section>`;
}

// Small math.
const lcCl = x => Math.max(0, Math.min(1, x)),
  lcSm = x => x * x * (3 - 2 * x),
  lcLp = (a, b, t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
// Camera at scroll p, with a slow drift t (seconds) so the city breathes.
function lcCam(p, t) {
  let i = 0;
  while (i < LCK.length - 2 && p > LCK[i + 1][0]) i++;
  const a = LCK[i],
    b = LCK[i + 1],
    k = lcSm(lcCl((p - a[0]) / (b[0] - a[0]))),
    pos = lcLp(a[1], b[1], k),
    tg = lcLp(a[2], b[2], k);
  pos[1] += Math.sin(t * 0.5) * 0.18;
  pos[2] += Math.sin(t * 0.31) * 0.25;
  let F = [tg[0] - pos[0], tg[1] - pos[1], tg[2] - pos[2]];
  const n = Math.hypot(...F);
  F = F.map(v => v / n);
  let R = [-F[2], 0, F[0]];
  const rn = Math.hypot(...R);
  R = R.map(v => v / rn);
  const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
  return { pos, F, R, U };
}

let LCP = -1,
  LCcv = null,
  LCrun = false,
  LCvis = false;
// Draw one frame.
function lcDraw(t) {
  const sec = $("lsx"),
    cv = $("lcc");
  if (!sec || !cv) return;
  const rm = lsRM(),
    r = sec.getBoundingClientRect(),
    run = Math.max(1, sec.offsetHeight - innerHeight),
    p = rm ? 0.62 : lcCl(-r.top / run),
    W = cv.clientWidth,
    H = cv.clientHeight,
    phone = W < 700,
    d = Math.min(phone ? 1.5 : 2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
  }
  // Words: which scene.
  const sc = p < 0.18 ? 0 : p < 0.44 ? 1 : p < 0.7 ? 2 : 3;
  if (sec._sc !== sc) {
    sec._sc = sc;
    sec.querySelectorAll(".lcx").forEach(e => e.classList.toggle("on", +e.dataset.s === sc));
    sec.querySelectorAll(".lcd li").forEach((e, i) => e.classList.toggle("on", i === sc));
  }
  const g = cv.getContext("2d");
  g.setTransform(d, 0, 0, d, 0, 0);
  // Sky: espresso with a warm glow.
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1b120b");
  bg.addColorStop(0.55, "#120c08");
  bg.addColorStop(1, "#0b0705");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const gl = g.createRadialGradient(W * 0.7, H * 0.35, 10, W * 0.7, H * 0.35, Math.max(W, H) * 0.7);
  gl.addColorStop(0, "rgba(227,168,87,0.20)");
  gl.addColorStop(1, "rgba(227,168,87,0)");
  g.fillStyle = gl;
  g.fillRect(0, 0, W, H);

  const cam = lcCam(p, rm ? 0 : t / 1000),
    f = H * (phone ? 0.95 : 1.05),
    cx = W / 2,
    cy = H / 2,
    far = 70,
    P = (x, y, z) => {
      const dx = x - cam.pos[0],
        dy = y - cam.pos[1],
        dz = z - cam.pos[2],
        Z = dx * cam.F[0] + dy * cam.F[1] + dz * cam.F[2];
      if (Z < 0.15) return null;
      const X = dx * cam.R[0] + dy * cam.R[1] + dz * cam.R[2],
        Y = dx * cam.U[0] + dy * cam.U[1] + dz * cam.U[2];
      // Mirrored, so time runs left to right on screen (an account that grows climbs to the right).
      return [cx - (f * X) / Z, cy - (f * Y) / Z, Z];
    };
  const rows = LCW.rows.slice(0, phone ? 8 : 12),
    nC = phone ? 52 : 64;
  // Ground grid.
  g.lineWidth = 1;
  for (let ri = -1; ri <= rows.length; ri++) {
    const z = LCZ(ri) + 1.6,
      a = P(-8, 0, z),
      b = P(70, 0, z);
    if (a && b) {
      g.strokeStyle = "rgba(246,236,222,0.05)";
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
  }
  for (let x = -5; x <= 70; x += 5) {
    const a = P(x, 0, -3),
      b = P(x, 0, LCZ(rows.length));
    if (a && b) {
      g.strokeStyle = "rgba(246,236,222,0.035)";
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
  }
  // Candles: build, sort far to near, draw.
  const boxes = [];
  rows.forEach((row, ri) => {
    const z = LCZ(ri);
    for (let i = 0; i < nC; i++) {
      const k = row.c[i],
        x = i,
        dx = x - cam.pos[0],
        dz = z - cam.pos[2],
        dist = Math.hypot(dx, (LCY(k.c) - cam.pos[1]) * 0.5, dz);
      if (dist > far) continue;
      boxes.push({ ri, i, k, x, z, dist, kind: row.k });
    }
  });
  boxes.sort((a, b) => b.dist - a.dist);
  const desk = lcCl((p - 0.7) / 0.15);
  for (const B of boxes) {
    const up = B.k.c >= B.k.o,
      fog = 1 - lcCl((B.dist - 14) / (far - 14)),
      hl = B.ri === 0 ? 1 : 0.55 + desk * 0.45,
      a = fog * hl;
    if (a < 0.03) continue;
    const x0 = B.x - 0.3,
      x1 = B.x + 0.3,
      z0 = B.z - 0.45,
      z1 = B.z + 0.45,
      y0 = LCY(Math.min(B.k.o, B.k.c)),
      y1 = Math.max(y0 + 0.08, LCY(Math.max(B.k.o, B.k.c))),
      col = up ? [154, 215, 168] : [242, 128, 110];
    // Wick.
    const w0 = P(B.x, LCY(B.k.l), B.z),
      w1 = P(B.x, LCY(B.k.h), B.z);
    if (w0 && w1) {
      g.strokeStyle = `rgba(${col},${a * 0.7})`;
      g.lineWidth = Math.max(0.6, 7 / w0[2]);
      g.beginPath();
      g.moveTo(w0[0], w0[1]);
      g.lineTo(w1[0], w1[1]);
      g.stroke();
    }
    // Faces that look at the camera: top, then a side along x, then a side along z.
    const faces = [];
    if (cam.pos[1] > y1) faces.push([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], 1]);
    else if (cam.pos[1] < y0)
      faces.push([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0.45]);
    const zf = cam.pos[2] < z0 ? z0 : cam.pos[2] > z1 ? z1 : null;
    if (zf != null) faces.push([[x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf], 0.72]);
    const xf = cam.pos[0] < x0 ? x0 : cam.pos[0] > x1 ? x1 : null;
    if (xf != null) faces.push([[xf, y0, z0], [xf, y0, z1], [xf, y1, z1], [xf, y1, z0], 0.55]);
    for (const fc of faces) {
      const q = fc.slice(0, 4).map(v => P(v[0], v[1], v[2]));
      if (q.some(v => !v)) continue;
      const sh = fc[4];
      g.fillStyle = `rgba(${Math.round(col[0] * sh)},${Math.round(col[1] * sh)},${Math.round(col[2] * sh)},${a * 0.92})`;
      g.beginPath();
      g.moveTo(q[0][0], q[0][1]);
      for (let j = 1; j < 4; j++) g.lineTo(q[j][0], q[j][1]);
      g.closePath();
      g.fill();
    }
  }
  // Scene 2: the gold line over your candles, and the red one over a street without stops.
  const ln = lcCl((p - 0.3) / 0.3);
  const line = (ri, color, width, dash, prog) => {
    const row = LCW.rows[ri],
      z = LCZ(ri),
      m = Math.max(1, Math.floor(prog * (nC - 1)));
    g.setLineDash(dash);
    for (const [wd, al] of [
      [width * 4, 0.16],
      [width, 1]
    ]) {
      g.strokeStyle = color.replace("A", al);
      g.lineWidth = wd;
      g.beginPath();
      let st = false;
      for (let i = 0; i <= m; i++) {
        const q = P(i, LCY(row.c[i].c) + 0.6, z);
        if (!q) continue;
        st ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
        st = true;
      }
      g.stroke();
    }
    g.setLineDash([]);
  };
  if (ln > 0) {
    line(0, "rgba(243,209,151,A)", 3, [], ln);
    if (ln > 0.35) line(3, "rgba(242,128,110,A)", 2, [8, 8], lcCl((ln - 0.35) / 0.65));
  }
  // Balance counters.
  if (sc === 2 || rm) {
    const k = lcCl((p - 0.44) / 0.24),
      i = Math.floor(k * (nC - 1)),
      c0 = LCW.rows[0].c,
      c3 = LCW.rows[3].c,
      bal = 10000 * (c0[i].c / c0[0].o),
      no = 10000 * (c3[i].c / c3[0].o),
      b1 = $("lcbal"),
      b2 = $("lcno");
    if (b1) b1.textContent = "$" + Math.round(bal).toLocaleString("en-US");
    if (b2) b2.textContent = "$" + Math.round(no).toLocaleString("en-US");
  }
  // Scene 3: a name at the start of each street.
  if (desk > 0) {
    g.font = `600 ${phone ? 11 : 13}px Heebo, Figtree, sans-serif`;
    rows.forEach((row, ri) => {
      const q = P(nC + 1, 0.2, LCZ(ri));
      if (!q) return;
      g.fillStyle =
        row.k === 2 ? `rgba(242,128,110,${desk})` : `rgba(246,236,222,${desk * (ri ? 0.75 : 1)})`;
      g.fillText(ri ? tr("Trader") + " " + "ABCDEFGHIJKL"[ri] : tr("You"), q[0], q[1]);
    });
    g.textAlign = "left";
  }
  // Dust in the light.
  for (const [x, y, z, s] of LCW.dust) {
    const q = P(x, y + Math.sin(t / 2000 + s * 6) * 0.4, z);
    if (!q || q[2] > 40) continue;
    g.fillStyle = `rgba(243,209,151,${0.25 * (1 - q[2] / 40)})`;
    g.beginPath();
    g.arc(q[0], q[1], Math.max(0.5, 6 / q[2]), 0, 6.283);
    g.fill();
  }
}

// Keep drawing while the opening is on screen (slow drift); stop when it is not.
function lcLoop(t) {
  if (!LCvis || !$("lcc")) {
    LCrun = false;
    return;
  }
  lcDraw(t);
  if (lsRM()) {
    LCrun = false;
    return;
  }
  requestAnimationFrame(lcLoop);
}
function lcStart() {
  if (LCrun) return;
  LCrun = true;
  requestAnimationFrame(lcLoop);
}
// Watch for the landing page being drawn, and for the opening entering or leaving the screen.
let LCio = null;
new MutationObserver(() => {
  const c = $("lcc");
  if (!c || c === LCcv) return;
  LCcv = c;
  if (LCio) LCio.disconnect();
  LCio = new IntersectionObserver(es => {
    LCvis = es.some(e => e.isIntersecting);
    if (LCvis) lcStart();
  });
  LCio.observe($("lsx"));
  requestAnimationFrame(t => lcDraw(t));
}).observe(document.documentElement, { childList: true, subtree: true });
addEventListener("resize", () => requestAnimationFrame(t => lcDraw(t)));
// The arrow under the buttons: on to the next scene.
document.addEventListener("click", e => {
  if (!(e.target.closest && e.target.closest("[data-lcnext]"))) return;
  scrollBy({ top: innerHeight * 1.1, behavior: lsRM() ? "auto" : "smooth" });
});
