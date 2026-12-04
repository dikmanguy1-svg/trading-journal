/*
 * 17-landing-plans.js — part of the TradeInk app script.
 *
 * Landing page, part 2.
 * - PLANP: plan prices (USD on the English site, ILS on the Hebrew site).
 * - lsPlans(): the plans section. lsHTML(): the whole landing page.
 * - lsAuto / lsMotion / lsFrame: scroll-driven animation of the landing steps.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// Landing page style switches.
const LSW = "w-dark w-italic w-compact";
// Compact landing layout is on.
const LSC0 = () => LSW.includes("w-compact");
/* Plans & pricing on the landing page: display only, no payments. Features that don't exist yet carry a "Soon" tag.
   Prices live only here (PLANP), so they are easy to change later (e.g. VAT on the shekel prices). English shows USD, Hebrew shows ILS. ym = yearly price per month. */
// Plan prices (monthly / yearly; USD and ILS).
const PLANP = {
  USD: {
    pat: { m: 4.99, y: 44.99 },
    dis: { m: 9.99, y: 89.99 },
    mas: { m: 14.99, y: 134.99 },
    team: { m: 14.99, y: 134.99 }
  },
  ILS: {
    pat: { m: 15, y: 129 },
    dis: { m: 29, y: 259 },
    mas: { m: 49, y: 439 },
    team: { m: 49, y: 439 }
  }
};
// Team plan size (per trader): at least 3, up to 20. Above that: Organization.
const PLTEAM = { min: 3, max: 20 };
// Where teams and organizations write to us. Empty = "contact details coming soon".
const LNMAIL = "";
// HTML of the plans section.
function lsPlans(he) {
  const cur = he ? "ILS" : "USD",
    sym = he ? "₪" : "$",
    fm = v => {
      v = Math.round(v * 100) / 100;
      return sym + (Number.isInteger(v) ? String(v) : v.toFixed(2));
    },
    S1 = `<span class="soon">Soon</span>`,
    pr = PLANP[cur];
  const NM = {
      st: ["Starter", "מתחיל"],
      pat: ["Patient", "סבלני"],
      dis: ["Disciplined", "ממושמע"],
      mas: ["Master", "מאסטר"]
    },
    P = [
      {
        k: "st",
        t: "Start building discipline.",
        f: [
          "Trade journal (up to 10 trades a month)",
          "Risk calculator",
          "Daily pulse and stock screening (up to 10 checks a month, one strategy)",
          "Stocks scanner: 1 scan, up to 5 stocks",
          "Dashboard for the last 30 days",
          "XP and streaks",
          ["Cost of indiscipline (total only)", 1]
        ]
      },
      {
        k: "pat",
        t: "For investors building wealth slowly.",
        lead: "Everything in Starter, plus:",
        f: [
          "Long-term holdings",
          "Fixed monthly deposit",
          "Compound interest calculator",
          "CSV import",
          "Stocks scanner: 2 scans, up to 25 stocks"
        ]
      },
      {
        k: "dis",
        t: "For traders who decide before they click.",
        rec: 1,
        lead: "Everything in Starter, plus:",
        f: [
          "Unlimited trades and checks",
          "All trading tools, no limits",
          "Full history",
          "CSV import from your broker",
          ["Full cost of indiscipline breakdown", 1],
          ["Wick, the AI coach", 1],
          "Stocks scanner: 5 scans, up to 50 stocks"
        ]
      },
      {
        k: "mas",
        t: "Everything, in one place.",
        lead: "Everything in Disciplined and Patient, plus:",
        f: [
          "All trading tools from Disciplined, no limits",
          "All long-term tools from Patient",
          ["Full cost of indiscipline breakdown", 1],
          ["Wick, the AI coach, with more messages", 1],
          "Stocks scanner: unlimited scans, all stocks",
          ["Broker auto-sync", 1]
        ]
      }
    ];
  const price = x => {
    const q = pr[x.k];
    if (!q) return `<p class="plp"><b data-nt>${he ? "חינם" : "Free"}</b></p>`;
    return `<p class="plp pm"><b data-nt>${fm(q.m)}</b><span class="plm">/ month</span></p><p class="plp py"><b data-nt>${fm(q.y)}</b><span class="plm">/ year</span><small class="mut"><span data-nt>${fm(q.y / 12)}</span> <span>/ month</span></small><small class="plsv" data-nt>${(() => {
      const sv = q.m * 12 - q.y,
        pc = Math.round((sv / (q.m * 12)) * 100);
      return he ? `חוסכים ${fm(sv)} (${pc}%)` : `Save ${fm(sv)} (${pc}%)`;
    })()}</small></p>`;
  };
  const tp = pr.team,
    cards = `<div class="lnpc"><article class="lnp"><h3>Individual</h3><p class="lnpp" data-nt>${he ? `מחינם ועד ${fm(pr.mas.m)} לחודש` : `Free to ${fm(pr.mas.m)} a month`}</p><p class="lnpt">Four plans for swing, day and long-term traders.</p><button type="button" class="cta" data-lngo="plind">See individual plans</button></article>
<article class="lnp lnpd"><span class="lnpb">Early access</span><h3>Team</h3><p class="lnpp"><b data-nt>${fm(tp.m)}</b> <span>per trader / month</span></p><p class="lnpy mut sm" data-nt>${he ? `בשנתי: ${fm(tp.y)} לסוחר לשנה` : `Yearly: ${fm(tp.y)} per trader / year`}</p><p class="lnpt" data-nt>${he ? `מינימום ${PLTEAM.min} סוחרים, עד ${PLTEAM.max}.` : `At least ${PLTEAM.min} traders, up to ${PLTEAM.max}.`}</p><p class="pll">Everything in Master for each trader, plus:</p><ul><li><span>Team lead dashboard</span> ${S1}</li><li><span>Shared risk rules</span> ${S1}</li><li><span>Roles and permissions</span> ${S1}</li><li><span>Report export</span> ${S1}</li></ul><button type="button" class="cta" data-lngo="lncon">Join the waitlist</button></article>
<article class="lnp"><h3>Organization</h3><p class="lnpp">Custom</p><p class="lnpt">Prop firms, funds, trading schools and courses, advisors and portfolio managers. More than 20 traders.</p><p class="pll">Everything in Team, plus settings for your needs.</p><button type="button" class="gh" data-lngo="lncon">Contact us</button></article></div>`;
  return `<section class="plans" id="plans" aria-labelledby="plh"><h2 id="plh">Plans and pricing</h2>${cards}
 <p class="lnpromo"><span>14-day free trial on every paid plan. First 50 sign-ups: 3 months free, then 50% off for as long as you stay subscribed.</span> <span class="mut">Individual plans only.</span></p>
 <h3 class="lnh3" id="plind">Individual plans</h3>
 <div class="plsw" role="group" aria-label="Billing period"><button type="button" class="on" data-pl="m" aria-pressed="true">Monthly</button><button type="button" data-pl="y" aria-pressed="false">Yearly</button></div>
 <p class="mut sm plrn">Renewal and cancellation terms will be shown before you pay.</p>
 <div class="plg">${P.map(x => `<article class="plc${x.rec ? " rec" : ""}">${x.rec ? `<span class="plb">Recommended</span>` : ""}<h3 data-nt>${NM[x.k][he ? 1 : 0]}</h3><p class="plt">${x.t}</p>${price(x)}<button class="${x.rec ? "cta" : "gh"} plgb" type="button">Start free</button>${x.lead ? `<p class="pll">${x.lead}</p>` : ""}<ul>${x.f.map((f, i) => (Array.isArray(f) ? `<li${i > 2 ? ' class="plx"' : ""}><span>${f[0]}</span> ${S1}</li>` : `<li${i > 2 ? ' class="plx"' : ""}><span>${f}</span></li>`)).join("")}</ul></article>`).join("")}</div>
 <p class="plall"><button type="button" class="gh sm" data-pla aria-expanded="false"><span class="pl1">See all features ▾</span><span class="pl2">Show less ▴</span></button></p>
 <p class="pln mut">${he ? `<span>המחירים כוללים מע"מ.</span> ` : ""}<span>Paid plans are not on sale yet.</span> <span>Prices and offers may change before launch. The final price, including any tax, will be shown before you pay.</span></p></section>`;
}
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("[data-pla]");
  if (a) {
    const sec = a.closest(".plans"),
      on = !sec.classList.contains("all");
    sec.classList.toggle("all", on);
    a.setAttribute("aria-expanded", String(on));
    return;
  }
  const b = e.target.closest && e.target.closest("[data-pl]");
  if (!b) return;
  const y = b.dataset.pl === "y",
    sec = b.closest(".plans");
  if (!sec) return;
  sec.classList.toggle("yr", y);
  sec.querySelectorAll("[data-pl]").forEach(x => {
    const on = (x.dataset.pl === "y") === y;
    x.classList.toggle("on", on);
    x.setAttribute("aria-pressed", String(on));
  });
});
// HTML of the whole landing page.
function lsHTML() {
  for (const k in LSA) delete LSA[k];
  LSM.clear();
  for (const k in LSS) delete LSS[k];
  const he = LANG === "he",
    tick = `<span class="ls-tick" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" fill="none" stroke="#1a1400" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  const Q = [
    "Is the overall market trend on my side?",
    "Do I know exactly where my stop is?",
    "Is my risk within my 1% rule?",
    "Is the reward at least twice the risk?",
    "Am I calm, not chasing?"
  ];
  const F = he
    ? [
        ["סימול", "NVDA"],
        ["כיוון", "לונג"],
        ["כניסה", "$180.00"],
        ["סטופ", "$172.00"],
        ["יציאה", "$196.00"],
        ["תוצאה", "+2.0R"],
        ["סיבה", "פריצה מעל הבסיס עם מחזור. פעלתי לפי התוכנית."]
      ]
    : [
        ["Ticker", "NVDA"],
        ["Side", "Long"],
        ["Entry", "$180.00"],
        ["Stop", "$172.00"],
        ["Exit", "$196.00"],
        ["Result", "+2.0R"],
        ["Reason", "Breakout over the base on volume. Followed the plan."]
      ];
  return `<div class="ls-prog" id="lsp" aria-hidden="true"></div><section class="land ls ${LSW}">
<div class="ls-ch" id="ls1"><div class="ls-stage"><div class="ls-hero lnhero" id="lsh"><div class="lnh-tx"><p class="lnkick">Professional trading journal · for traders and teams</p><h1>${he ? `משמעת שאפשר למדוד.<br>לכל סוחר, ולכל <em>השולחן</em>.` : `Discipline you can measure.<br>For every trader, and the whole <em>desk</em>.`}</h1><p class="ls-sub">Every trade with its plan, risk and stop. A private trader gets a coach. A team lead gets one view of every trader.</p><p class="ls-btns"><button class="cta" id="lsplans" type="button">See plans</button><button class="gh" id="lgb" type="button">Start free</button><button class="gh" type="button" data-lngo="lnteam">For teams and organizations</button></p><p class="mut sm"><span>Free to start. Your journal is private: other users cannot see it.</span> <span>Not investment advice.</span></p></div>
<div class="lnbal" aria-label="Example: account balance card"><div class="lnbt"><span>Account balance</span><span>Example</span></div><div class="lnbn" data-nt>$10,920</div><div class="lnbp"><span><small>Free cash</small><b data-nt>$9,800</b></span><span><small>Open trades</small><b data-nt>$1,120</b></span><span><small>Long-term</small><b data-nt>$0</b></span></div><svg viewBox="0 0 400 110" aria-hidden="true"><path d="M0 96 L60 86 L120 90 L180 66 L240 70 L300 44 L360 38 L400 20" fill="none" stroke="#b5711f" stroke-width="3" stroke-linejoin="round"/></svg><div class="lnbc"><span class="lnup"><span data-nt>+2.9%</span> <span>this month</span></span><span class="lnst"><span>Stop on</span> <span data-nt>100%</span> <span>of trades</span></span></div></div></div><div class="ls-hint" id="lshi"><button type="button" class="ls-chev" id="lschev" aria-label="Scroll to see how it works"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><div class="ls-peek" aria-hidden="true"><div class="ls-q on"><span class="ls-tick"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" fill="none" stroke="#1a1400" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Is the overall market trend on my side?</span></div></div></div></div>
<section class="lnwho" id="lnwho" aria-labelledby="lnwh"><h2 id="lnwh">What do you want to do?</h2><p class="mut">The same journal, and what each person needs to see.</p><div class="lndr"><button type="button" class="lndoor" data-lngo="plans"><span class="lnk2">I trade</span><b>Run my trading seriously</b><span class="lnd-t">Journal, risk calculator, stop on every trade, reports, long-term portfolio and an AI coach.</span><span class="lnchips"><span>Swing</span><span>Day trading</span><span>Long-term</span></span></button><button type="button" class="lndoor lndark" data-lngo="lnteam"><span class="lnk2">I run a team or an organization</span><b>See every trader in one place</b><span class="lnd-t">Trading teams and small funds, prop firms, trading schools, advisors and portfolio managers.</span><span class="lnchips"><span>Early access</span></span></button></div></section>
<div class="ls-steps"><div class="ls-ch" id="ls2"><div class="ls-stage"><div class="ls-grid"><div class="ls-tx"><div class="ls-k">Before you buy</div><h2>Five checks.<br>Every time.</h2><p class="ls-lead">A short daily pulse keeps the plan in front of you, before you press buy.</p></div>
<div class="ls-panel ls-pn">${Q.map(q => `<div class="ls-q">${tick}<span>${q}</span></div>`).join("")}<div class="ls-st" id="lsst" data-nt aria-hidden="true"></div></div></div></div></div>
<div class="ls-ch" id="ls3"><div class="ls-stage"><div class="ls-grid"><div class="ls-tx"><div class="ls-k">After you sell</div><h2>One honest note.</h2><p class="ls-lead">Log the trade and the reason. The journal does the math, so you see what really works.</p></div>
<div class="ls-panel ls-pn"><div class="ls-f" data-nt>${F.map((f, i) => `<div class="ls-fld${i === 6 ? " ls-wide" : ""}"><span class="ls-l">${f[0]}</span><div data-v="${esc(f[1])}"${i === 5 ? ' class="pos"' : ""} aria-label="${esc(f[0] + ": " + f[1])}"></div></div>`).join("")}</div></div></div></div></div>
<div class="ls-ch" id="ls4"><div class="ls-stage"><div class="ls-grid"><div class="ls-tx"><div class="ls-k">Over time</div><h2>Progress starts the day you start tracking.</h2><p class="ls-lead">Every entry adds to the picture: win rate, average R, your best setups.</p></div>
<div class="ls-panel ls-pn">${lsChart()}<div class="ls-ax" aria-hidden="true"><span>Day 1</span><span>Today</span></div><p class="mut sm">Illustration, not real results.</p></div></div></div></div>
</div><section class="lnteam" id="lnteam" aria-labelledby="lnth"><div class="lntw"><div class="lnt-tx"><span class="lnpb">Early access</span><h2 id="lnth">For the whole desk</h2><p>One team lead screen: who risks too much, who trades without a stop, and who keeps the rules. Shared risk rules and a report for every trader.</p><button type="button" class="cta" data-lngo="lncon">Join the waitlist</button></div><div class="lnt-tb"><div class="wrap"><table><caption class="vh">Example team overview</caption><thead><tr><th>Trader</th><th>This month</th><th>Stop</th><th>Rules broken</th></tr></thead><tbody><tr><td>Trader A</td><td class="pos" data-nt>+3.1%</td><td data-nt>100%</td><td data-nt>0</td></tr><tr><td>Trader B</td><td class="neg" data-nt>−1.4%</td><td data-nt>82%</td><td class="neg" data-nt>3</td></tr><tr><td>Trader C</td><td class="pos" data-nt>+0.6%</td><td data-nt>100%</td><td data-nt>1</td></tr></tbody></table></div><p class="mut sm">Example figures. The team lead screen is coming soon.</p></div></div></section>${lsPlans(he)}
<section class="lncon" id="lncon" aria-labelledby="lnch"><h2 id="lnch">Teams and organizations</h2><p>Early access for teams opens soon. Tell us about your team and we will be in touch.</p>${LNMAIL ? `<p><a class="cta" href="mailto:${esc(LNMAIL)}?subject=TradeInk%20teams">Write to us</a> <span data-nt>${esc(LNMAIL)}</span></p>` : `<p class="mut">Contact details are coming soon.</p>`}</section>
${WLON ? `<form id="wl" class="card wl" novalidate><h2>Not ready yet? Join the waitlist</h2><p class="mut">Leave your email and we will keep you posted about new features and launch offers.</p><label class="vh" for="wle">Email</label><input type="email" id="wle" maxlength="254" autocomplete="email" placeholder="you@example.com"><label class="chk"><input type="checkbox" id="wlc"> I agree to receive updates and offers about TradeInk by email. I can unsubscribe at any time.</label><button class="cta" type="submit">Join the waitlist</button><p id="wlm" class="mut sm" role="status"></p></form>` : ""}</section>`;
}
// Landing animation timers and durations.
const LSA = {},
  LSD = { ls2: 6000, ls3: 7500, ls4: 6000 };
// Landing animation loop running.
let lsRun = false;
// Progress of an auto-playing landing step.
function lsAuto(id) {
  const el = $(id);
  if (!el) return 0;
  if (LSA[id] == null) {
    const rr = el.getBoundingClientRect();
    if (
      rr.top < innerHeight * (LSC0() ? 0.75 : 0.2) &&
      (!el.closest(".hsnap") || (rr.left < innerWidth * 0.6 && rr.right > innerWidth * 0.4))
    ) {
      LSA[id] = performance.now();
      if (!lsRun) {
        lsRun = true;
        requestAnimationFrame(lsLoop);
      }
    } else return 0;
  }
  return Math.min(1, (performance.now() - LSA[id]) / LSD[id]);
}
// Landing animation loop.
function lsLoop() {
  lsFrame();
  const now = performance.now();
  if (Object.keys(LSA).some(k => now - LSA[k] < LSD[k] + 50) && document.querySelector(".ls"))
    requestAnimationFrame(lsLoop);
  else lsRun = false;
}
/* Apple-style motion: values ease toward their scroll target every frame (time-based, so equally smooth on any screen).
   Chapters overlap: the next one rises in while the previous one drifts away, so the screen is never empty. Native scrolling is untouched. */
// Landing motion targets.
const LSM = new Map();
// Landing motion loop state.
let lsMR = false,
  lsMT = 0;
// Where each landing element should be for the scroll position.
function lsTarget() {
  const out = [],
    rm = lsRM(),
    H = innerHeight,
    cl = v => Math.min(1, Math.max(0, v)),
    ease = t => 1 - Math.pow(1 - t, 3);
  const h = $("lsh");
  if (h && !LSC0()) {
    const p = rm ? 0 : lsP("ls1");
    out.push([h, { o: 1 - p, y: -p * 36, s: 1 - p * 0.08 }]);
  }
  for (const id of ["ls2", "ls3", "ls4"]) {
    const sec = $(id);
    if (!sec) continue;
    const r = sec.getBoundingClientRect(),
      tx = sec.querySelector(".ls-tx"),
      pn = sec.querySelector(".ls-pn");
    if (rm) {
      if (tx) out.push([tx, { o: 1, y: 0, s: 1 }]);
      if (pn) out.push([pn, { o: 1, y: 0, s: 1 }]);
      continue;
    }
    if (LSC0()) {
      const e = Math.max(sec._e || 0, ease(cl((H - r.top) / H / 0.32)));
      sec._e = e;
      if (tx) out.push([tx, { o: e, y: (1 - e) * 20, s: 1 }]);
      if (pn) out.push([pn, { o: e, y: (1 - e) * 28, s: 1 }]);
      continue;
    }
    const a = (H - r.top) / H,
      e1 = ease(cl(a / 0.42)),
      e2 = ease(cl((a - 0.06) / 0.42)),
      ex = cl((H - r.bottom) / (H * 0.55)),
      fade = 1 - ex * 0.55,
      shrink = 1 - ex * 0.035;
    if (tx) out.push([tx, { o: e1 * fade, y: (1 - e1) * 44, s: shrink }]);
    if (pn) out.push([pn, { o: e2 * fade, y: (1 - e2) * 64, s: (0.955 + e2 * 0.045) * shrink }]);
  }
  return out;
}
// Start the smooth landing motion.
function lsMotion() {
  if (!lsMR) {
    lsMR = true;
    lsMT = 0;
    requestAnimationFrame(lsMStep);
  }
}
// One frame of the landing motion.
function lsMStep(t) {
  const dt = lsMT ? Math.min(64, t - lsMT) : 16.7;
  lsMT = t;
  const a = 1 - Math.exp(-dt / 70);
  let busy = false;
  const rm = lsRM();
  for (const [el, g] of lsTarget()) {
    let c = LSM.get(el);
    if (!c || rm) {
      c = { ...g };
      LSM.set(el, c);
    }
    for (const k of ["o", "y", "s"]) {
      const d = g[k] - c[k];
      if (Math.abs(d) > (k === "y" ? 0.02 : 0.0002)) {
        c[k] += d * a;
        busy = true;
      } else c[k] = g[k];
    }
    const o = Math.max(0, Math.min(1, c.o)).toFixed(3),
      tr = rm ? "" : `translate3d(0,${c.y.toFixed(2)}px,0) scale(${c.s.toFixed(4)})`;
    if (el._o !== o) {
      el._o = o;
      el.style.opacity = o;
    }
    if (el._t !== tr) {
      el._t = tr;
      el.style.transform = tr;
    }
  }
  if (busy && document.querySelector(".ls")) requestAnimationFrame(lsMStep);
  else lsMR = false;
}
// Scroll progress through a landing section (0 to 1).
function lsP(id) {
  const el = $(id);
  if (!el) return 0;
  const r = el.getBoundingClientRect(),
    run = el.offsetHeight - innerHeight;
  return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 1;
}
// Landing state cache.
const LSS = {};
// Run fn only when a landing value changes.
function lsSet(k, v, fn) {
  if (LSS[k] !== v) {
    LSS[k] = v;
    fn();
  }
}
// Update the landing page for the scroll position.
function lsFrame() {
  const root = document.querySelector(".ls");
  if (!root) return;
  const rm = lsRM(),
    he = LANG === "he",
    d = document.documentElement;
  const pb = $("lsp");
  if (pb) {
    const w = rm
      ? 0
      : Math.round((scrollY / Math.max(1, d.scrollHeight - innerHeight)) * 1000) / 10;
    lsSet("pb", w, () => (pb.style.transform = `scaleX(${w / 100})`));
  }
  const p1 = rm ? 0 : lsP("ls1"),
    hi = $("lshi"),
    pk = document.querySelector(".ls-peek");
  if (hi) {
    const o = Math.round(Math.max(0, 1 - p1 * 4) * 100) / 100;
    lsSet("hi", o, () => {
      hi.style.opacity = String(o);
      hi.style.visibility = o ? "" : "hidden";
      if (pk) {
        pk.style.opacity = String(o);
        pk.style.visibility = o ? "" : "hidden";
      }
    });
  }
  lsMotion();
  const p2 = rm ? 1 : lsAuto("ls2"),
    n = Math.min(5, Math.floor(p2 * 6));
  lsSet("n", n, () => {
    root.querySelectorAll(".ls-panel .ls-q").forEach((q, i) => q.classList.toggle("on", i < n));
    const st = $("lsst");
    if (st) {
      st.textContent =
        n === 5
          ? he
            ? "מוכן לעסקה"
            : "Ready to trade"
          : he
            ? `${n} מתוך 5 סומנו`
            : `${n} of 5 checked`;
      st.classList.toggle("ok", n === 5);
    }
  });
  const fl = [...root.querySelectorAll(".ls-f [data-v]")],
    tot = fl.reduce((a, f) => a + f.dataset.v.length, 0),
    p3 = rm ? 1 : lsAuto("ls3"),
    typed = Math.round(p3 * tot);
  lsSet("ty", typed, () => {
    let left = typed,
      car = false;
    fl.forEach(f => {
      const v = f.dataset.v,
        k = Math.max(0, Math.min(v.length, left));
      left -= v.length;
      f.textContent = v.slice(0, k);
      if (!car && k < v.length && typed < tot) {
        f.insertAdjacentHTML("beforeend", '<span class="ls-car"></span>');
        car = true;
      } else if (k < v.length) car = true;
    });
  });
  const p4 = rm ? 1 : lsAuto("ls4"),
    qo = rm || p4 > 0.85;
  // Candles: once step 3 starts, the browser plays them one by one (CSS delays). Never reversed.
  const ch = root.querySelector(".ls-chart");
  if (ch && (rm || p4 > 0)) ch.classList.add("go");
  lsSet("q", qo, () => {
    const q = $("lsq");
    if (q) q.classList.toggle("on", qo);
  });
}
// Scroll update waiting for the next frame.
let lsT = false;
addEventListener(
  "scroll",
  () => {
    if (lsT || !document.querySelector(".ls")) return;
    lsT = true;
    requestAnimationFrame(() => {
      lsT = false;
      lsFrame();
    });
  },
  { passive: true }
);
addEventListener("resize", () => lsFrame());

// New landing parts (4.12): scroll to a part of the page (individual plans, the team contact).
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-lngo]");
  if (!b) return;
  const t = $(b.dataset.lngo);
  if (!t) return;
  scrollTo({
    top: t.getBoundingClientRect().top + scrollY - 70,
    behavior: lsRM() ? "auto" : "smooth"
  });
  const f = t.querySelector("a, button");
  if (f) setTimeout(() => f.focus({ preventScroll: true }), 400);
});
