// The site as an app: a button marked data-install, and a line marked data-install-how for browsers that have no install window.
(() => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  const all = s => [...document.querySelectorAll(s)], ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1); let ask;
  const how = () => { const en = document.documentElement.lang === "en"; return ios ? (en ? "Tap Share, then Add to Home Screen." : "اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».") : (en ? "Open the browser menu, then choose Install." : "افتح قائمة المتصفح، ثم اختر «تثبيت» أو «إضافة إلى الشاشة الرئيسية»."); };
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; });
  addEventListener("appinstalled", () => all("[data-install],[data-install-how]").forEach(e => e.hidden = true));
  all("[data-install]").forEach(b => { b.hidden = false; b.addEventListener("click", async () => { if (ask) { const a = ask; ask = null; a.prompt(); return; } all("[data-install-how]").forEach(p => { p.textContent = how(); p.hidden = false; }); }); });
})();
