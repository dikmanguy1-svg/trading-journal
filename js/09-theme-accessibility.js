/*
 * 09-theme-accessibility.js — part of the TradeInk app script.
 *
 * Light / dark theme and the Accessibility menu
 * (text size, high contrast, underline links, reduce motion, handwriting).
 * Handwriting (15.11): personal notes in a handwritten font (class hw-on, css/13). Off = regular font.
 *
 * All js/*.js files share one global scope and run in the order index.html lists them.
 */

// Theme: "l" light, "d" dark or "i" Ink (unlocked at level 10; saved on this device).
var TH = (() => {
  try {
    let v = localStorage.getItem("tj_theme");
    // Espresso is the only Pro look. Everyone sees it once; after that the theme button decides.
    if (!localStorage.getItem("tj_esp1")) {
      localStorage.setItem("tj_esp1", "1");
      v = "e";
      localStorage.setItem("tj_theme", "e");
    }
    if (v === "p" || v === "n") v = "e";
    return v === "d" || v === "i" || v === "e" ? v : "l";
  } catch (e) {
    return "l";
  }
})();
// Apply the theme.
function thApply() {
  document.documentElement.classList.toggle("th-l", TH === "l");
  document.documentElement.classList.toggle("th-i", TH === "i");
  // Pro themes (css/14-pro.css): p = forest, e = espresso, n = midnight.
  document.documentElement.classList.toggle("th-p", TH === "p" || TH === "e" || TH === "n");
  document.documentElement.classList.toggle("pe", TH === "e");
  document.documentElement.classList.toggle("pn", TH === "n");
  const b = $("th");
  if (b) {
    const ink = typeof inkOk === "function" && inkOk();
    b.textContent =
      TH === "l"
        ? "Dark"
        : TH === "d"
          ? ink
            ? "Ink"
            : "Espresso"
          : TH === "i"
            ? "Espresso"
            : "Light";
  }
  try {
    localStorage.setItem("tj_theme", TH);
  } catch (e) {}
}
// Device storage key for the accessibility settings.
const AYK = "tj_a11y";
// Accessibility settings.
let AY = { z: 0, c: 0, u: 0, m: 0, h: 0 };
// Read saved accessibility settings from this device.
try {
  const o = JSON.parse(localStorage.getItem(AYK) || "{}");
  AY = {
    z: Math.max(0, Math.min(3, o.z | 0)),
    c: o.c ? 1 : 0,
    u: o.u ? 1 : 0,
    m: o.m ? 1 : 0,
    h: o.h ? 1 : 0
  };
} catch (e) {}
// Apply the accessibility settings.
function ayApply() {
  const h = document.documentElement;
  h.classList.toggle("ay-c", !!AY.c);
  h.classList.toggle("ay-u", !!AY.u);
  h.classList.toggle("ay-m", !!AY.m);
  h.classList.toggle("hw-on", !!AY.h);
  h.style.setProperty("--ayz", [1, 1.15, 1.3, 1.5][AY.z]);
  $("ayc").checked = !!AY.c;
  $("ayu").checked = !!AY.u;
  $("aym2").checked = !!AY.m;
  if ($("ayh")) $("ayh").checked = !!AY.h;
  try {
    localStorage.setItem(AYK, JSON.stringify(AY));
  } catch (e) {}
}
// Connect the Accessibility menu.
function ayInit() {
  const m = $("aym"),
    b = $("ay"),
    op = o => {
      m.hidden = !o;
      b.setAttribute("aria-expanded", o ? "true" : "false");
      if (o) $("ayx").focus();
      else b.focus();
    };
  b.onclick = () => op(m.hidden);
  $("ayx").onclick = () => op(false);
  m.addEventListener("keydown", e => {
    if (e.key === "Escape") op(false);
  });
  $("ayp").onclick = () => {
    AY.z = Math.min(3, AY.z + 1);
    ayApply();
  };
  $("ays").onclick = () => {
    AY.z = Math.max(0, AY.z - 1);
    ayApply();
  };
  $("ayc").onchange = e => {
    AY.c = e.target.checked ? 1 : 0;
    ayApply();
  };
  $("ayu").onchange = e => {
    AY.u = e.target.checked ? 1 : 0;
    ayApply();
  };
  $("aym2").onchange = e => {
    AY.m = e.target.checked ? 1 : 0;
    ayApply();
  };
  if ($("ayh"))
    $("ayh").onchange = e => {
      AY.h = e.target.checked ? 1 : 0;
      ayApply();
    };
  $("ayr").onclick = () => {
    AY = { z: 0, c: 0, u: 0, m: 0, h: 0 };
    ayApply();
  };
  ayApply();
}
