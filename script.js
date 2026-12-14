const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;

// Year
document.getElementById("year").textContent = new Date().getFullYear();

// Theme toggle (initial theme is set by the inline script in <head>)
const themeBtn = document.querySelector(".theme-btn");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const applyTheme = (t) => {
  root.setAttribute("data-theme", t);
  if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#0c0d10" : "#f5f6f7");
  if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
};
applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch { /* storage unavailable */ }
  });
}

// Local time in New Delhi
const clock = document.getElementById("clock");
if (clock) {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
  const tick = () => { clock.textContent = `${fmt.format(new Date())} IST`; };
  tick();
  setInterval(tick, 15000);
}

// ---------------------------------------------------------------------------
// Career trace: position bars and compute durations from data-start/data-end
// (YYYY-MM, or "now"). Months are inclusive, so Oct 2024 → Jan 2025 = 4 months.
// ---------------------------------------------------------------------------
const trace = document.querySelector(".trace");
if (trace) {
  const now = new Date();
  const toIndex = (v) => {
    if (v === "now") return now.getFullYear() * 12 + now.getMonth();
    const [y, m] = v.split("-").map(Number);
    return y * 12 + (m - 1);
  };
  const fmtDur = (months) => {
    const y = Math.floor(months / 12), m = months % 12;
    if (!y) return `${m} mo`;
    return m ? `${y} yr ${m} mo` : `${y} yr${y > 1 ? "s" : ""}`;
  };

  const spans = [...trace.querySelectorAll(".span")];
  const starts = spans.map((s) => toIndex(s.dataset.start));
  const ends = spans.map((s) => toIndex(s.dataset.end));
  const axisStart = Math.min(...starts);
  const axisEnd = Math.max(...ends) + 1; // end of the last month
  const total = axisEnd - axisStart;

  spans.forEach((s, i) => {
    const a = starts[i], b = ends[i] + 1;
    const bar = s.querySelector(".span-bar");
    bar.style.setProperty("--l", `${((a - axisStart) / total) * 100}%`);
    bar.style.setProperty("--w", `${((b - a) / total) * 100}%`);
    bar.style.setProperty("--i", i);
    s.querySelector(".span-dur").textContent = fmtDur(b - a);
  });

  const totalEl = document.getElementById("trace-total");
  if (totalEl) totalEl.textContent = fmtDur(total);

  // Axis ticks: January of each year inside the range, plus "now" at the end.
  const axis = trace.querySelector(".axis-track");
  if (axis) {
    const firstYear = Math.ceil(axisStart / 12);
    for (let y = firstYear; y * 12 < axisEnd; y++) {
      const pos = ((y * 12 - axisStart) / total) * 100;
      if (pos <= 2 || pos >= 90) continue;
      const t = document.createElement("span");
      t.className = "tick";
      t.style.left = `${pos}%`;
      t.innerHTML = `<span>${y}</span>`;
      axis.appendChild(t);
    }
    const end = document.createElement("span");
    end.className = "tick end";
    end.style.right = "0";
    end.innerHTML = "<span>now</span>";
    axis.appendChild(end);
  }

  if (reduceMotion || !("IntersectionObserver" in window)) {
    trace.classList.add("run");
  } else {
    const tio = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { trace.classList.add("run"); tio.disconnect(); }
    }, { threshold: 0.25 });
    tio.observe(trace);
  }
}

// ---------------------------------------------------------------------------
// Nav: border on scroll, active link, and the pipeline rail's progress
// ---------------------------------------------------------------------------
const nav = document.querySelector(".nav");
const railList = document.querySelector(".rail ol");
const railLinks = [...document.querySelectorAll(".rail a")];
const navLinks = [...document.querySelectorAll(".nav-links a")];
const sectionIds = ["intro", "work", "projects", "skills", "contact"];
const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

const onScroll = () => {
  const y = window.scrollY;
  nav.classList.toggle("scrolled", y > 10);

  // active section = last one whose top has passed 40% of the viewport
  const mark = y + window.innerHeight * 0.4;
  let active = sections[0]?.id;
  sections.forEach((s) => { if (s.offsetTop <= mark) active = s.id; });
  const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 4;
  if (atBottom) active = sections[sections.length - 1]?.id;
  const ai = sectionIds.indexOf(active);

  navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${active}`));
  railLinks.forEach((a) => {
    const i = sectionIds.indexOf(a.dataset.sec);
    a.classList.toggle("active", i === ai);
    a.classList.toggle("done", i < ai);
  });
  if (railList) railList.style.setProperty("--p", railLinks.length > 1 ? String(ai / (railLinks.length - 1)) : "0");
};
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);

// Mobile menu
const menuBtn = document.querySelector(".menu-btn");
if (menuBtn) {
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menuBtn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  document.querySelectorAll(".mobile-menu a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
}

// Copy buttons
document.querySelectorAll(".copy").forEach((btn) => {
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Copied ✓";
      btn.classList.add("done");
      setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("done"); }, 1600);
    } catch { /* clipboard unavailable */ }
  });
});

// Count-up numbers
function countUp(el) {
  const to = parseFloat(el.dataset.count);
  const dec = parseInt(el.dataset.dec || "0", 10);
  const dur = 1200;
  const start = performance.now();
  const step = (t) => {
    const p = Math.min((t - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = (to * eased).toFixed(dec);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Reveal on scroll (+ trigger count-ups)
const targets = document.querySelectorAll(".metric, .sec-head, .job, .svc, .manifest, .contact-grid");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(countUp);
      // drop the stagger once revealed so hover effects respond instantly
      setTimeout(() => { e.target.style.transitionDelay = ""; }, 900);
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
  targets.forEach((el, idx) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${(idx % 4) * 60}ms`;
    io.observe(el);
  });
}
