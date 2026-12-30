// Shared behaviour for every page: language, links, viewer, certificates, tabs, motion.
document.documentElement.classList.add("js");
const TG = "https://t.me/mas_note", WA = "https://wa.me/9647876004990", WA_CMG = "https://wa.me/9647847506600", SITE = "https://mohammedameensajjad-web.github.io/";
const DOCS = {
  cv: {ar: "السيرة الذاتية", en: "Curriculum Vitae"},
  "ws-engineer": {ar: "ورشة الطالب المهندس × الذكاء الاصطناعي", en: "The Engineering Student × AI — slides"},
  "ws-civil": {ar: "ورشة الهندسة المدنية والذكاء الاصطناعي", en: "Civil Engineering & AI — slides"},
  "ai-station": {ar: "تقرير محطة أدوات الذكاء الاصطناعي — 1447هـ", en: "AI Tools Station — 1447 AH report"},
  "ai-station-guide": {ar: "دليل زائر محطة الذكاء الاصطناعي — 1448هـ", en: "AI Tools Station — 1448 AH visitor guide"},
  certs: {ar: "الشهادات", en: "Certificates"}
};
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const en = () => document.documentElement.lang === "en";
const STATIC = location.search.includes("static");
let MAN = null, CERTS = [], CF = "all", rotTimer;

$$(".tg").forEach(a => a.href = a.dataset.id ? `${TG}/${a.dataset.id}` : TG);
const yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();

// Current page in the nav and the mobile tab bar
const page = document.body.dataset.page;
$$("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === page));

// WhatsApp links carry a ready message
// CMG (manufacturing) orders go to CMG's own number; everything else to the work number.
let waTo = document.body.classList.contains("t-cmg") ? "cmg" : "";
function waText(topic) {
  return (waTo === "cmg" ? WA_CMG : WA) + "?text=" + encodeURIComponent((en() ? "Hi, I'd like to talk about " : "مرحباً، أريد أتواصل بخصوص ") + topic + ".");
}
function waLinks() {
  const L = en();
  $$(".wa").forEach(a => a.href = waText(L ? a.dataset.msgEn || "a project" : a.dataset.msg || "مشروع"));
}

// Language
function setLang(l) {
  document.documentElement.lang = l; document.documentElement.dir = l === "en" ? "ltr" : "rtl";
  $$("[data-en]").forEach(el => {
    if (el.dataset.ar === undefined) el.dataset.ar = el.innerHTML;
    el.innerHTML = l === "en" ? el.dataset.en : el.dataset.ar;
  });
  const b = $("#lang"); if (b) b.textContent = l === "en" ? "عربي" : "EN";
  waLinks(); if (CERTS.length) renderCerts(); rotWords();
  try { localStorage.setItem("lang", l) } catch (e) {}
}
const lb = $("#lang"); if (lb) lb.onclick = () => setLang(en() ? "ar" : "en");
let saved = null; try { saved = localStorage.getItem("lang") } catch (e) {}
setLang(saved || (new URLSearchParams(location.search).get("lang") === "en" ? "en" : "ar"));

// Rotating words in the home headline

function rotWords() {
  const r = $(".rot"); if (!r) return;
  const words = (en() ? r.dataset.wordsEn : r.dataset.words).split("|");
  r.innerHTML = words.map((w, i) => `<span class="${i ? "" : "on"}">${w}</span>`).join("");
  clearInterval(rotTimer);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let i = 0;
  rotTimer = setInterval(() => {
    const s = r.children; s[i].classList.remove("on"); i = (i + 1) % s.length; s[i].classList.add("on");
  }, 2400);
}

// Reveal on scroll
const rv = $$(".rv");
if (STATIC || !("IntersectionObserver" in window)) rv.forEach(e => e.classList.add("in"));
else {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } }), {rootMargin: "0px 0px -8% 0px"});
  rv.forEach(e => io.observe(e));
}

// Counters
$$("[data-count]").forEach(el => {
  const end = +el.dataset.count, pre = el.dataset.pre || "", run = () => {
    if (STATIC) { el.textContent = pre + end; return }
    const t0 = performance.now(), d = 1400;
    const step = t => { const k = Math.min(1, (t - t0) / d); el.textContent = pre + Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step) };
    requestAnimationFrame(step);
  };
  if (!("IntersectionObserver" in window)) return run();
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { run(); io.disconnect() } });
  io.observe(el);
});

// Sub tabs (about page), routed on the hash
const panes = $$(".tabpane");
if (panes.length) {
  const show = id => {
    if (id === "workshops") return location.replace("academy.html#workshops");
    if (!document.getElementById(id)) id = panes[0].id;
    panes.forEach(p => p.hidden = p.id !== id && p.dataset.with !== id);
    $$(".stabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === id));
    $$(".tabpane:not([hidden]) .rv").forEach(e => e.classList.add("in"));
  };
  $$(".stabs button").forEach(b => b.onclick = () => { history.replaceState(null, "", "#" + b.dataset.tab); show(b.dataset.tab); scrollTo({top: 0}) });
  addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
}

// Certificates: thumbnails with filters; "key" ones first; click to enlarge
const GROUPS = {tech: ["تقنية ومعتمدة", "Technical"], pro: ["تطوير مهني وريادة", "Professional"], honor: ["تكريم وتطوع", "Recognition"]};
let KEY = []; // certs.json entries marked "key"
if ($("#certlist")) CF = "key";
let SHOWN = [];
function renderCerts() {
  const box = $("#certlist"); if (!box) return;
  const L = en(), f = $("#cfilters");
  f.innerHTML = [["key", L ? `Key · ${KEY.length}` : `الأساسية · ${KEY.length}`], ["all", L ? `All · ${CERTS.length}` : `الكل · ${CERTS.length}`]]
    .concat(Object.entries(GROUPS).map(([k, v]) => [k, `${L ? v[1] : v[0]} · ${CERTS.filter(c => c.g === k).length}`]))
    .map(([k, t]) => `<button type="button" data-f="${k}" class="${k === CF ? "on" : ""}">${t}</button>`).join("");
  f.querySelectorAll("button").forEach(b => b.onclick = () => { CF = b.dataset.f; renderCerts() });
  SHOWN = CF === "key" ? KEY.filter(i => CERTS[i]) : CERTS.map((c, i) => i).filter(i => CF === "all" || CERTS[i].g === CF);
  box.innerHTML = SHOWN.map((i, k) => { const c = CERTS[i];
    return `<button type="button" class="cert" data-k="${k}"><span class="th"><img data-x="${c.img.replace("/certs/", "/certs/t/")}" alt="" loading="lazy" draggable="false"></span><b>${L ? c.te : c.ta}</b><small>${L ? c.ie : c.ia}${c.d ? " · " + c.d : ""}</small></button>` }).join("");
  box.querySelectorAll(".cert").forEach(b => b.onclick = () => openCert(+b.dataset.k));
}
// Lightbox shared by certificates and screenshots: LB = [{src, t, s}]
let LBK = 0, LB = [];
function openCert(k) {
  const L = en();
  LB = SHOWN.map(i => { const c = CERTS[i]; return {src: c.img, t: L ? c.te : c.ta, s: (L ? c.ie : c.ia) + (c.d ? " · " + c.d : "")} });
  openLB(k);
}
function openLB(k) {
  if (!$("#lb")) {
    document.body.insertAdjacentHTML("beforeend", `<div class="lb" id="lb" role="dialog" aria-modal="true"><img id="lbimg" alt=""><div class="cap"><b id="lbt"></b><small id="lbs"></small><div id="lbd"></div></div>
      <div class="ctl"><button type="button" id="lbn" aria-label="next"><svg class="i" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><span class="n" id="lbc"></span><button type="button" id="lbp" aria-label="previous"><svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button><button type="button" id="lbx" aria-label="close">✕</button></div></div>`);
    const lb = $("#lb");
    lb.onclick = e => { if (e.target === lb) closeLB() };
    lb.oncontextmenu = e => e.preventDefault();
    $("#lbx").onclick = closeLB;
    $("#lbn").onclick = () => openLB((LBK + 1) % LB.length);
    $("#lbp").onclick = () => openLB((LBK - 1 + LB.length) % LB.length);
    let x0 = null;
    lb.addEventListener("touchstart", e => x0 = e.touches[0].clientX, {passive: true});
    lb.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) (dx > 0 ? $("#lbn") : $("#lbp")).click(); x0 = null });
  }
  LBK = k; const it = LB[k], img = $("#lbimg");
  img.style.animation = "none"; img.offsetHeight; img.style.animation = "";
  img.dataset.x = it.src; $("#lbt").textContent = it.t; $("#lbs").textContent = it.s || ""; $("#lbd").innerHTML = it.d || ""; $("#lb").scrollTop = 0;
  $("#lbc").textContent = `${k + 1} / ${LB.length}`;
  $("#lb").classList.add("on"); document.body.style.overflow = "hidden";
}
function closeLB() { const lb = $("#lb"); if (lb) lb.classList.remove("on"); document.body.style.overflow = "" }
addEventListener("keydown", e => {
  const lb = $("#lb"); if (!lb || !lb.classList.contains("on")) return;
  if (e.key === "Escape") closeLB();
  if (e.key === "ArrowLeft") $("#lbn").click();
  if (e.key === "ArrowRight") $("#lbp").click();
});
// Screenshot galleries: <div data-gallery> holding .shot buttons (data-src, title in <b>, caption in <small>)
$$("[data-gallery]").forEach(g => {
  const all = [...g.querySelectorAll(".shot")];
  all.forEach(b => b.onclick = () => {
    const shots = all.filter(x => !x.hidden), k = shots.indexOf(b);
    LB = shots.map(x => ({src: x.dataset.src, t: x.querySelector("b").textContent, s: x.querySelector("small") ? x.querySelector("small").textContent : "", d: x.querySelector(".det") ? x.querySelector(".det").innerHTML : ""}));
    openLB(k);
  });
});
$$("[data-open-gallery]").forEach(b => b.onclick = () => { const s = document.querySelector(`#${b.dataset.openGallery} .shot`); if (s) s.click() });
if ($("#certlist")) fetch("assets/docs/certs.json?v=31").then(r => r.json()).then(c => { CERTS = c; KEY = c.flatMap((x, i) => x.key ? [i] : []); renderCerts() }).catch(() => {});

// Study projects: filter by field; the gallery follows what is shown
$$("#sfilters button").forEach(b => b.onclick = () => {
  $$("#sfilters button").forEach(x => x.classList.toggle("on", x === b));
  $$("#sgal .shot").forEach(s => { s.hidden = b.dataset.sg !== "all" && s.dataset.g !== b.dataset.sg; s.classList.add("in") });
});
// Books: tap to open the cover a little more
$$(".book").forEach(b => b.onclick = () => { const on = !b.classList.contains("open"); $$(".book.open").forEach(x => x.classList.remove("open")); b.classList.toggle("open", on) });

// View-only document viewer
if ($$("[data-doc]").length) {
  document.body.insertAdjacentHTML("beforeend", `<div class="viewer" id="viewer" role="dialog" aria-modal="true"><div class="vbar"><b id="vtitle"></b><small id="vcount"></small><button class="vclose" id="vclose" aria-label="إغلاق">✕</button></div><div class="vpages" id="vpages"></div></div>`);
  fetch("assets/docs/manifest.json?v=31").then(r => r.json()).then(m => MAN = m).catch(() => {});
}
function openDoc(slug, page) {
  const d = MAN && MAN[slug]; if (!d) return;
  const V = $("#viewer"), VP = $("#vpages"), L = en(), shown = d.pages.length, total = d.total;
  $("#vtitle").textContent = DOCS[slug][L ? "en" : "ar"];
  $("#vcount").textContent = shown < total ? (L ? `${shown} of ${total} pages` : `${shown} من ${total} صفحة`) : (L ? `${total} pages` : `${total} صفحة`);
  VP.innerHTML = d.pages.map(p => `<img data-x="${p}" alt="" loading="lazy" draggable="false">`).join("") +
    `<div class="vnote">${L ? "Preview only." : "للعرض فقط."}${shown < total ? (L ? " Full document on request." : " النسخة الكاملة عند الطلب.") : ""}</div>`;
  V.classList.add("on"); document.body.style.overflow = "hidden"; VP.scrollTop = 0;
  if (page) setTimeout(() => VP.children[page] && VP.children[page].scrollIntoView({block: "start"}), 80);
  V.onclick = e => { if (e.target === V || e.target === VP) closeDoc() };
  V.oncontextmenu = e => e.preventDefault();
  $("#vclose").onclick = closeDoc;
}
function closeDoc() { const V = $("#viewer"); if (V) V.classList.remove("on"); document.body.style.overflow = "" }
$$("[data-doc]").forEach(b => b.addEventListener("click", () => openDoc(b.dataset.doc, 0)));
addEventListener("keydown", e => { if (e.key === "Escape") closeDoc() });

function showNum() { const n = $("#wnum"); if (n) n.textContent = waTo === "cmg" ? "0784 750 6600" : "0787 600 4990" }
// Contact page: pick a company, compose a WhatsApp message
const form = $("#cform");
if (form) {
  const sel = $("#cto");
  $$(".pick button").forEach(b => b.onclick = () => { sel.value = b.dataset.v; waTo = b.dataset.k; waLinks(); showNum(); $$(".pick button").forEach(x => x.classList.toggle("on", x === b)) });
  showNum();
  const want = new URLSearchParams(location.search).get("to");
  if (want) { const b = document.querySelector(`.pick button[data-k="${want}"]`); if (b) b.click() }
  form.addEventListener("submit", e => {
    e.preventDefault();
    const L = en(), to = sel.value, name = $("#cname").value.trim(), msg = $("#cmsg").value.trim();
    const text = (L ? `Hi, I'm contacting ${to}.` : `مرحباً، أتواصل ويا ${to}.`) + (name ? (L ? ` My name is ${name}.` : ` اسمي ${name}.`) : "") + (msg ? "\n" + msg : "");
    window.open((waTo === "cmg" ? WA_CMG : WA) + "?text=" + encodeURIComponent(text), "_blank");
  });
}
if ($("#qr") && window.qrcode) {
  try {
    const q = qrcode(0, "M"); q.addData(SITE); q.make();
    $("#qr").innerHTML = q.createSvgTag({cellSize: 6, margin: 0, scalable: true});
  } catch (e) {}
}
const vc = $("#vcard");
if (vc) vc.onclick = () => {
  const v = ["BEGIN:VCARD", "VERSION:3.0", "N:Sajjad;Mohammed Ameen;;;", "FN:Mohammed Ameen Sajjad", "ORG:MAS Business Solutions",
    "TITLE:Electronics & Communications Engineer", "TEL;TYPE=WORK:+9647876004990", "EMAIL:mohammed.ameen.sajjad@gmail.com",
    "URL:" + SITE, "END:VCARD"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([v], {type: "text/vcard"})); a.download = "Mohammed-Ameen.vcf"; a.click();
};

// Home: fine gold dust, drifting up very slowly behind the orbits. Calm on purpose.
const cv = $("#circuit");
if (cv && cv.getContext) {
  const ctx = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches || STATIC;
  let W, H, dust = [], run = true, raf, last = performance.now();
  const C = ["245,168,28", "243,217,160", "202,153,103"];
  function build() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dust = Array.from({length: Math.round(Math.min(90, W * H / 9000))}, (_, i) => ({x: Math.random() * W, y: Math.random() * H,
      v: 2 + Math.random() * 5, r: .5 + Math.random() ** 3 * 1.5, a: .15 + Math.random() * .5, ph: Math.random() * 6.28, c: C[i % 3]}));
  }
  function draw(now = performance.now()) {
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    ctx.clearRect(0, 0, W, H);
    for (const p of dust) {
      if (!still) { p.y -= p.v * dt; p.x += Math.sin(t * .2 + p.ph) * dt * 2; if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W } }
      ctx.fillStyle = `rgba(${p.c},${p.a * (.7 + .3 * Math.sin(t * .5 + p.ph))})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    if (!still && run) raf = requestAnimationFrame(draw);
  }
  build(); draw();
  addEventListener("resize", () => { build(); if (still) draw() });
  if ("IntersectionObserver" in window && !still) new IntersectionObserver(es => { run = es[0].isIntersecting; cancelAnimationFrame(raf); last = performance.now(); if (run) raf = requestAnimationFrame(draw) }).observe(cv);
}

// Story videos (home and each company page): play muted when on screen, pause when off. Sound is in the controls.
// The film travels scrambled and opens in memory only, so no address on the site is a film to save (rule 2026-12-30).
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
// It plays while it arrives: each piece is opened in memory and handed to the player. Block 0 holds the length in ms.
const MS = self.ManagedMediaSource || self.MediaSource, AV = 'video/mp4; codecs="avc1.640028,mp4a.40.2"', STREAM = !!MS?.isTypeSupported(AV);
const film = async v => {
  const parts = []; let secs = 0, end = false, bell = [], iv, at = 0, rest = new Uint8Array(0), ok, no;
  const first = new Promise((y, n) => { ok = y; no = n }), ring = () => { bell.forEach(f => f()); bell = [] }, news = () => new Promise(r => bell.push(r));
  const join = (a, b) => { const d = new Uint8Array(a.length + b.length); d.set(a); d.set(b, a.length); return d };
  const whole = (async () => {
    const k = await crypto.subtle.importKey("raw", (await sha("mohammed/light/1")).slice(0, 16), "AES-CTR", false, ["decrypt"]);
    const r = await fetch(`assets/v/${v.dataset.v}.bin`); if (!r.ok) throw Error(r.status);
    const rd = r.body.getReader();
    for (let done = false; !done;) {
      const x = await rd.read(); done = x.done; if (x.value) rest = join(rest, x.value);
      if (!done && rest.length < 65536) continue;
      if (!iv) { iv = rest.slice(0, 16); rest = rest.slice(16) }
      const cut = done ? rest.length : rest.length & ~15; if (!cut) continue;
      const c = iv.slice(), w = new DataView(c.buffer); w.setBigUint64(8, w.getBigUint64(8) + BigInt(at / 16));
      let d = new Uint8Array(await crypto.subtle.decrypt({name: "AES-CTR", counter: c, length: 64}, k, rest.subarray(0, cut))); rest = rest.slice(cut);
      if (!at) { secs = new DataView(d.buffer).getUint32(0) / 1000; d = d.slice(16) }
      at += cut; parts.push(d); ok(); ring();
    }
    end = true; ring();
  })();
  let broken = false; whole.catch(e => { broken = true; no(e); ring(); v.film = null });
  const plainly = async () => { await whole; const t = v.currentTime; v.src = URL.createObjectURL(new Blob(parts, {type: "video/mp4"})); v.currentTime = t };
  if (!STREAM) return plainly();
  await first;
  const m = new MS; v.disableRemotePlayback = true;
  m.addEventListener("sourceopen", async () => {
    try {
      const b = m.addSourceBuffer(AV);
      for (let i = 0; ;) {
        while (i >= parts.length && !end) { await news(); if (broken) return }
        if (m.readyState !== "open") return;
        if (i >= parts.length) return m.endOfStream();
        if (!i) m.duration = secs;
        const fed = new Promise(r => b.onupdateend = r); b.appendBuffer(parts[i++]); await fed;
      }
    } catch { plainly().then(() => v.play()).catch(() => {}) }
  }, {once: true});
  v.src = URL.createObjectURL(m);
};
const need = v => v.film ||= film(v).catch(() => { v.film = null });
$$("video.autov").forEach(v => {
  v.muted = true; let seen = false;
  v.addEventListener("pointerdown", () => need(v), {once: true});
  if ("IntersectionObserver" in window && !STATIC) {
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); need(v).then(() => { if (seen) v.play().catch(() => {}) }) } }, {rootMargin: "600px"}).observe(v);
    new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting; if (seen) v.src && v.play().catch(() => {}); else if (!v.paused) v.pause() }), {threshold: .4}).observe(v);
  } else need(v);
});
for (const n of ["contextmenu", "dragstart"]) addEventListener(n, e => { if (e.target.closest && e.target.closest("img,video,canvas,picture")) e.preventDefault() });

// Loading splash: fades once the page has loaded (or after 8 s at most)
const sp = document.getElementById("splash");
if (sp) { const hide = () => { sp.classList.add("done"); setTimeout(() => sp.remove(), 500) }; if (document.readyState === "complete") hide(); else { addEventListener("load", hide); setTimeout(hide, 8000) } }

// Pointer spotlight and scroll progress
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  addEventListener("pointermove", e => {
    const el = e.target.closest && e.target.closest(".card,.cert,.door,.brand-card,.panel");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, {passive: true});
}
const prog = document.createElement("div"); prog.id = "prog"; document.body.appendChild(prog);
const onScroll = () => { const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})` };
addEventListener("scroll", onScroll, {passive: true}); onScroll();
