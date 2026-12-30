// Pictures travel scrambled and open in memory only: no address on the site is a picture to save.
(() => {
  const enc = new TextEncoder(), sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))), hex = u => [...u].map(b => b.toString(16).padStart(2, "0")).join("");
  const TY = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", svg: "image/svg+xml", avif: "image/avif", mp4: "video/mp4" }; let key;
  const open = async src => { const [p, q] = src.split("?"); key ??= sha("site/light/1").then(k => crypto.subtle.importKey("raw", k.slice(0, 16), "AES-CTR", false, ["decrypt"]));
    const r = await fetch(`x/${hex(await sha("x:" + p)).slice(0, 14)}.bin${q ? "?" + q : ""}`); if (!r.ok) throw Error(p + " " + r.status); const d = new Uint8Array(await r.arrayBuffer());
    return new Blob([await crypto.subtle.decrypt({ name: "AES-CTR", counter: d.slice(0, 16), length: 64 }, await key, d.subarray(16))], { type: TY[p.split(".").pop().toLowerCase()] }); };
  const fill = async (im, src) => { const u = URL.createObjectURL(await open(src)); if (im.dataset && im.dataset.x && im.dataset.x !== src) return; await new Promise(f => { im.loading = "eager"; im.onload = im.onerror = f; im.src = u; }); URL.revokeObjectURL(u); return im; };
  window.SL = { open, img: src => fill(new Image, src) };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), { rootMargin: "900px", scrollMargin: "900px" });
  const go = e => (e.dataset.p ? open(e.dataset.p).then(b => { e.poster = URL.createObjectURL(b); }) : fill(e, e.dataset.x)).catch(() => {});
  const take = e => { if (e.loading === "lazy" || e.dataset.p) io.observe(e); else go(e); }, SEL = "img[data-x],video[data-p]";
  document.querySelectorAll(SEL).forEach(take);
  new MutationObserver(ms => ms.forEach(m => { if (m.type === "attributes") return go(m.target); m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches(SEL)) take(n); n.querySelectorAll(SEL).forEach(take); }); })).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-x"] });
  for (const n of ["contextmenu", "dragstart"]) addEventListener(n, e => { if (e.target.closest && e.target.closest("img,video,canvas,picture,svg")) e.preventDefault(); }, true);
})();
