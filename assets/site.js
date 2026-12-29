// ===== הגדרות האתר – כאן משנים את מספר הוואטסאפ =====
const SITE = {
  whatsapp: "972507330050", // מספר בפורמט בינלאומי, בלי + ובלי 0 בהתחלה
  // קישורים לרשתות – להדביק כאן את הכתובת המלאה של כל פרופיל
  instagram: "https://www.instagram.com/moran_oded_brows",
  tiktok: "https://www.tiktok.com/@moranoded",
  facebook: "https://www.facebook.com/share/1JACKrFzzT/",
};

function waLink(message) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message || "היי מורן, אשמח לקבוע תור 🌸")}`;
}

// ===== הודעת וואטסאפ מהאתר – לפי העמוד שממנו פונים =====
// כל הודעה מהאתר מתחילה ב"הגעתי מהאתר", כדי שיהיה אפשר לספור כמה פניות הגיעו מהאתר
const PAGE_TOPIC = {
  "/courses": "הקורסים באקדמיה",
  "/courses/brow-design": "קורס עיצוב ושיקום הגבה",
  "/courses/microblading": "קורס המיקרובליידינג",
  "/courses/remover": "קורס הרימובר",
  "/courses/advanced": "ההשתלמות למקצועיות",
  "/treatments/brow-design": "עיצוב גבות",
  "/treatments/microblading": "מיקרובליידינג",
  "/treatments/hyperrealism": "היפראליזם",
  "/treatments/pigment-removal": "הסרת פיגמנט",
  "/shop": "המוצרים בחנות",
};
function siteWaMessage(raw) {
  const path = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  const topic = PAGE_TOPIC[path];
  const t = (raw || "").replace(/\s*🌸\s*$/, "").trim();
  // הודעה ספציפית (מוצר / טיפול / קורס) – רק מוסיפים "הגעתי מהאתר"
  const m = t.match(/^היי מורן,\s*אשמח\s+(.+)$/);
  if (m && /(להזמין|על |לעיצוב)/.test(m[1])) return `היי מורן, הגעתי מהאתר ואשמח ${m[1]} 🌸`;
  const wantsTurn = /לקבוע תור/.test(t);
  if (topic) {
    const isCourse = path.startsWith("/courses");
    if (wantsTurn && !isCourse && path !== "/shop") return `היי מורן, הגעתי מהאתר ואשמח לקבוע תור ל${topic} 🌸`;
    return `היי מורן, הגעתי מהאתר ואשמח לפרטים על ${topic} 🌸`;
  }
  return wantsTurn ? "היי מורן, הגעתי מהאתר ואשמח לקבוע תור 🌸" : "היי מורן, הגעתי מהאתר ואשמח לפרטים 🌸";
}

// כל קישור עם data-wa נפתח בוואטסאפ עם הודעה לפי העמוד
document.querySelectorAll("[data-wa]").forEach(a => {
  a.href = waLink(siteWaMessage(a.getAttribute("data-wa")));
  a.target = "_blank";
  a.rel = "noopener";
  a.addEventListener("click", () => {
    if (window.gtag) gtag("event", "whatsapp_click", { link_text: (a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 60) });
    if (window.fbq) fbq("track", "Contact");
  });
});

// קישורים לרשתות חברתיות
document.querySelectorAll("[data-social]").forEach(a => {
  const url = SITE[a.dataset.social];
  if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
  else a.addEventListener("click", e => e.preventDefault());
});

// סרטון בפתיחה – עוצר לפי בקשה, בהעדפת "בלי תנועה" או אם אין קובץ
const heroVideo = document.querySelector(".hero-video");
const vToggle = document.querySelector(".video-toggle");
if (heroVideo) {
  const extras = [...document.querySelectorAll(".hero-extra")];
  const allVids = () => [heroVideo, ...extras.filter(v => v.dataset.ready)];
  const setPaused = p => {
    allVids().forEach(v => { if (p) v.pause(); else v.play().catch(() => {}); });
    if (vToggle) { vToggle.classList.toggle("paused", p); vToggle.setAttribute("aria-label", p ? "הפעלת הסרטון" : "עצירת הסרטון"); }
  };
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-still");
  heroVideo.addEventListener("playing", () => { if (vToggle) vToggle.hidden = false; }, { once: true });
  vToggle?.addEventListener("click", () => setPaused(!heroVideo.paused));
  if (matchMedia("(min-width: 900px)").matches) extras.forEach(v => {
    v.addEventListener("loadedmetadata", () => { v.currentTime = +v.dataset.start || 0; v.dataset.ready = "1"; if (!still() && !(vToggle && vToggle.classList.contains("paused"))) v.play().catch(() => {}); }, { once: true });
    v.preload = "auto"; v.load();
  });
  if (still()) setPaused(true);
  // גיבוי: אם הטלפון חסם הפעלה אוטומטית (מצב חיסכון בסוללה) – מפעילים במגע/גלילה הראשונים
  const kick = () => {
    if (still() || (vToggle && vToggle.classList.contains("paused"))) return;
    allVids().forEach(v => { if (v.paused) v.play().catch(() => {}); });
    document.querySelectorAll(".video-slide video, .clinic-video").forEach(v => { if (v.paused && v.autoplay) v.play().catch(() => {}); });
  };
  ["touchstart", "pointerdown", "scroll", "keydown"].forEach(ev => window.addEventListener(ev, kick, { passive: true, once: true }));
  setTimeout(() => { if (heroVideo.paused) heroVideo.play().catch(() => {}); }, 600);
  new MutationObserver(() => { if (still()) setPaused(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
}

// תפריט בטלפון
const burger = document.querySelector(".burger");
const nav = document.querySelector(".nav");
if (burger && nav) {
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
}

// תתי-תפריטים (טיפולים / קורסים) – נפתחים ונסגרים בלחיצה
document.querySelectorAll(".nav .dropdown > button").forEach(btn => {
  btn.setAttribute("aria-expanded", "false");
  btn.addEventListener("click", () => {
    const dd = btn.parentElement;
    const open = !dd.classList.contains("open");
    document.querySelectorAll(".nav .dropdown.open").forEach(d => { d.classList.remove("open"); d.querySelector("button").setAttribute("aria-expanded", "false"); });
    if (open) { dd.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
  });
});

// אנימציית כניסה בגלילה
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

// הגדלת תמונות בגלריה
const lb = document.createElement("div");
lb.className = "lightbox";
lb.innerHTML = '<img alt="">';
document.body.appendChild(lb);
lb.addEventListener("click", () => lb.classList.remove("open"));
document.addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("open"); });
document.querySelectorAll(".ba-grid figure img, .ba-carousel figure img, .review-shot img, .grads img, .grads-carousel img, .works-carousel img, .tech-feature-img img, .pr-carousel img").forEach(img => {
  img.addEventListener("click", () => { lb.querySelector("img").src = img.src; lb.classList.add("open"); });
});

// טופס לידים – הפרטים נשלחים ונשמרים; אם השרת לא זמין, נפתחת הודעת וואטסאפ מוכנה כגיבוי
const form = document.getElementById("contactForm");
if (form) {
  const msg = form.querySelector(".form-msg");
  const btn = form.querySelector(".form-send");
  const waText = f => [
    `היי מורן, הגעתי מהאתר. אני ${f.get("name") || ""} 🌸`,
    f.get("phone") ? `טלפון: ${f.get("phone")}` : "",
    f.get("service") ? `מתעניינת ב: ${f.get("service")}` : "",
    f.get("message") || "",
  ].filter(Boolean).join("\n");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(form);
    msg.className = "form-msg";
    if (!String(f.get("name") || "").trim()) { msg.textContent = "נא למלא שם"; msg.classList.add("err"); form.name.focus(); return; }
    if (String(f.get("phone") || "").replace(/\D/g, "").length < 9) { msg.textContent = "נא למלא מספר טלפון תקין"; msg.classList.add("err"); form.phone.focus(); return; }
    if (!form.consent.checked) { msg.textContent = "נא לאשר את מדיניות הפרטיות"; msg.classList.add("err"); form.consent.focus(); return; }
    btn.disabled = true; btn.textContent = "שולחת…";
    try {
      const r = await fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.get("name"), phone: f.get("phone"), service: f.get("service"), message: f.get("message"), company: f.get("company"), page: location.pathname }) });
      if (!r.ok) throw new Error(r.status);
      form.innerHTML = '<div class="form-done"><h3>תודה! 🤍</h3><p>הפרטים התקבלו, ומורן תחזור אלייך בהקדם.</p></div>';
      if (window.fbq) {
        fbq("track", "Lead");
        fbq("track", "Contact"); // האירוע שהקמפיין ב-Meta מחפש
      }
      if (window.gtag) gtag("event", "generate_lead");
    } catch (err) {
      btn.disabled = false; btn.textContent = "שליחה";
      msg.textContent = "לא הצלחנו לשלוח כרגע – פותחת לך הודעת וואטסאפ מוכנה.";
      msg.classList.add("err");
      window.open(waLink(waText(f)), "_blank", "noopener");
    }
  });
}

// שנה בתחתית הדף
document.querySelectorAll("[data-year]").forEach(el => { el.textContent = new Date().getFullYear(); });

// קרוסלת המלצות – חיצים
document.querySelectorAll("[data-carousel]").forEach(c => {
  const track = c.querySelector(".track");
  const step = () => (track.querySelector(".slide")?.offsetWidth || 300) + 20;
  c.querySelector(".prev")?.addEventListener("click", () => track.scrollBy({ left: step() }));
  c.querySelector(".next")?.addEventListener("click", () => track.scrollBy({ left: -step() }));
  // ריצה אוטומטית הצידה (data-autoplay)
  if (c.dataset.autoplay !== "off") {
    const delay = parseInt(c.dataset.autoplay, 10) || (c.classList.contains("why-carousel") ? 4500 : 2000);
    let pausedUntil = 0;
    const pause = () => { pausedUntil = Date.now() + 6000; };
    ["pointerdown", "touchstart", "wheel", "keydown"].forEach(ev => track.addEventListener(ev, pause, { passive: true }));
    c.querySelectorAll(".car-btn").forEach(b => b.addEventListener("click", pause));
    // זז רק כשהקרוסלה מול העיניים – הדפדוף הראשון מהר, ואז בקצב הרגיל
    let visible = !("IntersectionObserver" in window), nextAt = Date.now() + 700;
    if (!visible) {
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.isIntersecting;
        if (visible) nextAt = Date.now() + 700;
      }), { threshold: 0.35 }).observe(c);
    }
    setInterval(() => {
      if (!visible || Date.now() < nextAt) return;
      if (Date.now() < pausedUntil || document.hidden || c.dataset.hold) return;
      if (document.documentElement.classList.contains("a11y-still") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      nextAt = Date.now() + delay;
      const atEnd = Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 8;
      if (atEnd) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: -step(), behavior: "smooth" });
    }, 150);
  }
});

// סרטונים בקרוסלה: כפתור קול
document.querySelectorAll(".video-slide").forEach(fig => {
  const v = fig.querySelector("video"), b = fig.querySelector(".vid-sound");
  const car = fig.closest("[data-carousel]");
  b?.addEventListener("click", e => {
    e.stopPropagation();
    const turnOn = v.muted;
    document.querySelectorAll(".video-slide video").forEach(o => { if (o !== v) { o.muted = true; o.closest(".video-slide").querySelector(".vid-sound")?.setAttribute("aria-pressed", "false"); } });
    v.muted = !turnOn; if (turnOn) { v.currentTime = 0; v.play().catch(() => {}); }
    b.setAttribute("aria-pressed", turnOn ? "true" : "false");
    b.setAttribute("aria-label", turnOn ? "השתקת קול" : "הפעלת קול");
    if (car) { if (turnOn) car.dataset.hold = "1"; else delete car.dataset.hold; }
  });
});

// ===== תפריט נגישות =====
(function () {
  const root = document.documentElement;
  const base = document.currentScript ? document.currentScript.src.replace(/assets\/site\.js.*$/, "") : "";
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem("a11y") || "{}"); } catch (e) {}
  const save = () => { try { localStorage.setItem("a11y", JSON.stringify(prefs)); } catch (e) {} };
  const apply = () => {
    root.style.fontSize = prefs.size ? (100 + prefs.size * 10) + "%" : "";
    ["contrast", "links", "font", "still"].forEach(k => root.classList.toggle("a11y-" + k, !!prefs[k]));
    panel.querySelectorAll("[data-toggle]").forEach(b => b.setAttribute("aria-pressed", prefs[b.dataset.toggle] ? "true" : "false"));
  };
  const btn = document.createElement("button");
  btn.className = "a11y-btn"; btn.type = "button"; btn.setAttribute("aria-label", "תפריט נגישות"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="M19 8.5c-2.2.6-4.6.9-7 .9s-4.8-.3-7-.9l-.5 1.9c1.8.5 3.7.8 5.6.9V14l-2 7h2.1l1.8-5.6 1.8 5.6H16l-2-7v-2.7c1.9-.1 3.8-.4 5.6-.9z"/></svg>';
  const panel = document.createElement("div");
  panel.className = "a11y-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "תפריט נגישות");
  panel.innerHTML = `<h3>נגישות</h3>
    <button type="button" data-act="bigger">הגדלת טקסט +</button>
    <button type="button" data-act="smaller">הקטנת טקסט −</button>
    <button type="button" data-toggle="contrast">ניגודיות גבוהה</button>
    <button type="button" data-toggle="links">הדגשת קישורים</button>
    <button type="button" data-toggle="font">גופן קריא</button>
    <button type="button" data-toggle="still">עצירת אנימציות</button>
    <button type="button" data-act="reset">איפוס</button>
    <a href="${base}accessibility.html">הצהרת נגישות</a>`;
  document.body.append(btn, panel);
  btn.addEventListener("click", () => { const o = panel.classList.toggle("open"); btn.setAttribute("aria-expanded", o ? "true" : "false"); });
  panel.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.toggle) prefs[b.dataset.toggle] = !prefs[b.dataset.toggle];
    if (b.dataset.act === "bigger") prefs.size = Math.min((prefs.size || 0) + 1, 5);
    if (b.dataset.act === "smaller") prefs.size = Math.max((prefs.size || 0) - 1, -2);
    if (b.dataset.act === "reset") prefs = {};
    save(); apply();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") panel.classList.remove("open"); });
  apply();
})();

// דף הבית: כותרת שקופה על הסרטון, הופכת ללבנה בגלילה או כשהתפריט פתוח
if (document.body.classList.contains("home")) {
  const hdr = document.querySelector(".header");
  const hero = document.querySelector(".hero-full");
  const upd = () => {
    const past = hero ? window.scrollY > hero.offsetTop + hero.offsetHeight - 120 : window.scrollY > 400;
    const menuOpen = document.querySelector(".nav.open");
    hdr.classList.toggle("solid", !!(past || menuOpen));
    hdr.classList.toggle("stuck", past);
  };
  window.addEventListener("scroll", upd, { passive: true });
  document.querySelector(".burger")?.addEventListener("click", () => setTimeout(upd, 0));
  upd();
}

// סרטונים בקרוסלה: נטענים ומתנגנים רק כשמגיעים אליהם
(() => {
  const vids = document.querySelectorAll("video[data-autoplay-inview]");
  if (!vids.length) return;
  const still = () => document.documentElement.classList.contains("a11y-still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !still()) { v.play().catch(() => {}); } else if (!e.isIntersecting) v.pause();
  }), { rootMargin: "200px" });
  vids.forEach(v => io.observe(v));
})();

// למה ללמוד אצל מורן: כפתורים שבוחרים הסבר
document.querySelectorAll(".why-tabs").forEach(box => {
  const tabs = [...box.querySelectorAll(".why-tab")];
  const show = t => {
    tabs.forEach(x => { const on = x === t; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1; box.querySelector("#" + x.getAttribute("aria-controls")).hidden = !on; });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t));
    t.addEventListener("keydown", e => {
      const d = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
      if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); show(n); }
    });
  });
  show(tabs[0]);
});

// נקודות מתחת לקרוסלת ההמלצות
document.querySelectorAll(".reviews-carousel").forEach(c => {
  const track = c.querySelector(".track");
  const slides = [...track.querySelectorAll(".slide")];
  if (slides.length < 2) return;
  const dots = document.createElement("div");
  dots.className = "car-dots";
  dots.setAttribute("aria-hidden", "true");
  slides.forEach((s, i) => {
    const d = document.createElement("button");
    d.type = "button"; d.tabIndex = -1;
    d.addEventListener("click", () => {
      const tr = track.getBoundingClientRect(), sr = s.getBoundingClientRect();
      track.scrollBy({ left: (sr.right - tr.right), behavior: "smooth" });
    });
    dots.appendChild(d);
  });
  c.after(dots);
  const mark = () => {
    const tr = track.getBoundingClientRect(); let best = 0, bestD = Infinity;
    slides.forEach((s, i) => { const d = Math.abs(s.getBoundingClientRect().right - tr.right); if (d < bestD) { bestD = d; best = i; } });
    [...dots.children].forEach((d, i) => d.classList.toggle("on", i === best));
  };
  track.addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true });
  window.addEventListener("resize", mark); mark();
});

// למה מורן: לחיצה על כרטיס מדגישה אותו
document.querySelectorAll(".why-grid").forEach(g => {
  const cards = [...g.querySelectorAll(".why-card")];
  const pick = c => cards.forEach(x => { const on = x === c; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  cards.forEach(c => {
    c.setAttribute("role", "button"); c.tabIndex = 0;
    // pointerup במקום click – ב־iOS הלחיצה הראשונה לפעמים "נבלעת"
    let sx = 0, sy = 0;
    c.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; });
    c.addEventListener("pointerup", e => { if (Math.abs(e.clientX - sx) < 10 && Math.abs(e.clientY - sy) < 10) pick(c); });
    c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(c); } });
  });
  pick(cards[0]);
});


// הודעת עוגיות – מופיעה פעם אחת; מדידה מופעלת רק אחרי אישור
(function () {
  let choice = null;
  try { choice = localStorage.getItem("mo-consent"); } catch (e) {}
  if (choice) return;
  const bar = document.createElement("div");
  bar.className = "cookie-bar";
  bar.setAttribute("role", "dialog");
  bar.setAttribute("aria-label", "הודעת עוגיות");
  bar.innerHTML = '<p>אפשר להשתמש בעוגיות כדי לשפר את האתר ולמדוד את הפרסום שלנו? <a href="/privacy.html">פרטים נוספים</a></p>' +
    '<div class="cookie-actions"><button type="button" class="cookie-yes">אישור</button><button type="button" class="cookie-no">לא עכשיו</button></div>';
  const set = v => {
    try { localStorage.setItem("mo-consent", v); } catch (e) {}
    if (v === "yes" && window.gtag) gtag("consent", "update", { analytics_storage: "granted", ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" });
    if (v === "yes" && window.fbq) fbq("consent", "grant");
    bar.remove();
    document.documentElement.style.removeProperty("--cookie-h");
  };
  bar.querySelector(".cookie-yes").addEventListener("click", () => set("yes"));
  bar.querySelector(".cookie-no").addEventListener("click", () => set("no"));
  setTimeout(() => {
    document.body.appendChild(bar);
    // כפתור הוואטסאפ הצף עולה מעל ההודעה כדי שלא יוסתר
    const fit = () => { if (bar.isConnected) document.documentElement.style.setProperty("--cookie-h", bar.offsetHeight + "px"); };
    fit(); addEventListener("resize", fit);
    requestAnimationFrame(() => bar.classList.add("show"));
  }, 1500);
})();
