/* SatoTech — interações e animações.
   Princípios: só transform/opacity nas animações; canvas pausa fora da tela;
   respeita prefers-reduced-motion. */
(() => {
  "use strict";
  const WA = "819064640042"; // WhatsApp oficial (satotech.jp)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- WhatsApp com mensagem por botão ---------- */
  $$("[data-wa]").forEach((a) => {
    a.href = `https://wa.me/${WA}?text=${encodeURIComponent(a.dataset.wa)}`;
    a.target = "_blank";
    a.rel = "noopener";
  });
  const y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  /* ---------- Split de palavras (título palavra por palavra) ---------- */
  $$("[data-split]").forEach((el) => {
    const st = el.dataset.stagger || 70;
    el.style.setProperty("--st", st + "ms");
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(" ");
  });
  // Parágrafo linha a linha (aproximação: quebra por vírgula/frase mantendo o fluxo)
  $$("[data-lines]").forEach((el) => {
    const parts = el.textContent.trim().split(/(?<=,)\s+/);
    el.innerHTML = parts.map((p, i) => `<span class="ln" style="--i:${i}">${p}</span>`).join("");
  });
  $$("[data-reveal]").forEach((el) => { if (el.dataset.delay) el.style.setProperty("--delay", el.dataset.delay + "ms"); });

  /* ---------- Reveal ao rolar ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  const startReveals = () => $$("[data-reveal],[data-split],[data-lines]").forEach((el) => {
    if (el.closest(".hero")) return; // o hero tem sequência própria
    io.observe(el);
  });

  /* ---------- Loader → página sobe → sequência do hero ----------
     Tempos medidos no vídeo: loader 0–2,2 s; página sobe 2,2–2,65 s;
     itens do hero com atrasos relativos à subida (definidos no CSS/HTML). */
  const loader = $("#loader");
  const root = document.documentElement;
  const heroSeq = () => {
    root.classList.add("ready");
    const hero = $(".hero");
    $$("[data-reveal],[data-split]", hero).forEach((el) => el.classList.add("in"));
    setTimeout(() => $("#circuit").classList.add("in"), reduce ? 0 : 1700);
  };
  const dropLoader = () => { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); };
  const skipLoader = reduce || root.classList.contains("no-loader");
  if (skipLoader) {
    dropLoader();
    root.classList.add("risen");
    requestAnimationFrame(() => { heroSeq(); startReveals(); });
  } else {
    setTimeout(() => {
      sessionStorage.setItem("st-loaded", "1");
      heroSeq();
      startReveals();
      setTimeout(dropLoader, 1300);
      setTimeout(() => root.classList.add("risen"), 1500);
    }, 2150);
  }

  /* ---------- Pílula flutuante depois do hero ---------- */
  const pill = $("#pill"), hero = $(".hero"), masthead = $("#masthead"), drawer = $("#drawer"), menuBtn = $(".pill__menu");
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const past = window.scrollY > hero.offsetHeight - masthead.offsetHeight;
    pill.classList.toggle("is-on", past);
    masthead.classList.toggle("is-gone", past);
    if (!past) setDrawer(false);
    updateGlobeRise();
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  const setDrawer = (open) => {
    drawer.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  };
  menuBtn.addEventListener("click", () => setDrawer(!drawer.classList.contains("is-open")));
  $$("a", drawer).forEach((a) => a.addEventListener("click", () => setDrawer(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });

  /* ---------- Indicador deslizante (abas e seletor) ---------- */
  const moveInd = (group, btn) => {
    const ind = group.querySelector(".tabs__ind, .switch__ind");
    ind.style.width = btn.offsetWidth + "px";
    ind.style.transform = `translateX(${btn.offsetLeft}px)`;
  };

  /* ---------- Abas O que é? / Como funciona? ---------- */
  const tabs = $(".tabs");
  const tabBtns = $$("[role=tab]", tabs);
  const selectTab = (btn) => {
    tabBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
      const panel = document.getElementById(b.getAttribute("aria-controls"));
      panel.hidden = !on;
      panel.classList.toggle("is-active", on);
    });
    moveInd(tabs, btn);
  };
  tabBtns.forEach((b) => b.addEventListener("click", () => selectTab(b)));
  tabs.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const i = tabBtns.indexOf(document.activeElement);
    const n = tabBtns[(i + (e.key === "ArrowRight" ? 1 : -1) + tabBtns.length) % tabBtns.length];
    n.focus(); selectTab(n);
  });

  /* ---------- Marquee: duplica conteúdo para loop contínuo ---------- */
  $$(".marquee__row").forEach((r) => { r.innerHTML += r.innerHTML; $$(".tag", r).slice(r.children.length / 2).forEach((t) => t.setAttribute("aria-hidden", "true")); });

  /* ---------- Bento: ladrilho de status que percorre a grade ---------- */
  const tiles = $$(".tiles i");
  if (tiles.length && !reduce) {
    const order = [5, 6, 2, 1, 9, 10, 7, 4];
    let k = 0;
    const icon = tiles[5].innerHTML;
    setInterval(() => {
      tiles.forEach((t) => { t.classList.remove("is-hot"); });
      const t = tiles[order[k++ % order.length]];
      if (!t.innerHTML) t.innerHTML = icon;
      t.classList.add("is-hot");
    }, 1600);
    tiles[5].classList.add("is-hot");
  } else if (tiles[5]) tiles[5].classList.add("is-hot");

  /* ---------- Planos: Implantação / Mensal ---------- */
  const sw = $(".switch");
  $$("button", sw).forEach((b) => b.addEventListener("click", () => {
    $$("button", sw).forEach((x) => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    moveInd(sw, b);
    const m = b.dataset.mode;
    $$("[data-impl]").forEach((el) => {
      el.style.opacity = 0;
      setTimeout(() => { el.textContent = el.dataset[m === "impl" ? "impl" : "mensal"]; el.style.opacity = 1; }, 200);
    });
  }));

  /* ---------- FAQ: acordeão (um aberto por vez) ---------- */
  $$(".acc__item").forEach((item) => {
    const q = $(".acc__q", item);
    q.addEventListener("click", () => {
      const open = !item.classList.contains("is-open");
      $$(".acc__item").forEach((o) => { o.classList.remove("is-open"); $(".acc__q", o).setAttribute("aria-expanded", "false"); });
      if (open) { item.classList.add("is-open"); q.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ---------- Demo Conecta+ ---------- */
  const demoSec = $(".demo"), form = $("#demoForm"), opts = $$(".opt"), slots = $$(".board__slot");
  let demoTimers = [], demoRan = false;
  const setStep = (i) => opts.forEach((o, j) => o.classList.toggle("is-active", j === i));
  const runDemo = () => {
    demoTimers.forEach(clearTimeout); demoTimers = [];
    const msg = ($("#demoMsg").value || "Nova solicitação pelo site").trim().slice(0, 80);
    slots.forEach((s) => (s.innerHTML = ""));
    slots[1].innerHTML = `<div class="ticket ghost s1"><b>Cliente anterior</b>Retorno de orçamento<small>Em andamento</small></div>`;
    slots[2].innerHTML = `<div class="ticket ghost s2"><b>Cliente anterior</b>Agendamento confirmado<small>Concluído</small></div>`;
    demoSec.classList.add("is-running");
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const ticket = (cls, label) => `<div class="ticket ${cls}"><b>Nova solicitação · site</b>${esc(msg)}<small>${label}</small></div>`;
    const seq = [
      [0, () => setStep(0)],
      [700, () => setStep(1)],
      [1400, () => { setStep(2); slots[0].insertAdjacentHTML("afterbegin", ticket("", "Novo")); }],
      [3000, () => { slots[0].firstElementChild?.remove(); slots[1].insertAdjacentHTML("afterbegin", ticket("s1", "Em andamento")); }],
      [4600, () => { setStep(3); slots[1].firstElementChild?.remove(); slots[2].insertAdjacentHTML("afterbegin", ticket("s2", "Concluído")); }],
    ];
    seq.forEach(([t, fn]) => demoTimers.push(setTimeout(fn, reduce ? 0 : t)));
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); runDemo(); });
  opts.forEach((o, i) => o.addEventListener("click", () => { if (!demoRan) { demoRan = true; runDemo(); } else setStep(i); }));
  new IntersectionObserver((es, ob) => es.forEach((e) => { if (e.isIntersecting) { setTimeout(() => { if (!demoRan) { demoRan = true; runDemo(); } }, 2600); ob.disconnect(); } }), { threshold: 0.45 }).observe($("#demo"));

  /* ---------- Globo pontilhado (canvas) ---------- */
  const JP = [[43.06, 141.35], [38.27, 140.87], [35.68, 139.69], [35.18, 136.9], [34.69, 135.5], [34.39, 132.45], [33.59, 130.4], [26.21, 127.68]];
  class Globe {
    constructor(canvas, opt) {
      this.c = canvas; this.ctx = canvas.getContext("2d"); this.o = opt;
      this.rot = (48 * Math.PI) / 180 - 0.6; // Japão entra de frente logo no início
      this.tilt = opt.tilt; this.visible = false; this.last = 0;
      const d = window.LAND_DOTS || [];
      this.pts = new Float32Array((d.length / 2) * 3);
      for (let i = 0, j = 0; i < d.length; i += 2, j += 3) {
        const lon = (d[i] * Math.PI) / 180, lat = (d[i + 1] * Math.PI) / 180;
        this.pts[j] = Math.cos(lat) * Math.cos(lon); this.pts[j + 1] = Math.sin(lat); this.pts[j + 2] = Math.cos(lat) * Math.sin(lon);
      }
      this.jp = JP.map(([la, lo]) => { const a = (la * Math.PI) / 180, b = (lo * Math.PI) / 180; return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; });
      this.stars = Array.from({ length: opt.stars }, () => [Math.random(), Math.random(), Math.random() * 1.2 + .3, Math.random() * 6.28]);
      this.resize(); addEventListener("resize", () => this.resize());
      new IntersectionObserver((es) => es.forEach((e) => { this.visible = e.isIntersecting; if (this.visible) this.loop(performance.now()); }), { rootMargin: "100px" }).observe(canvas);
    }
    resize() {
      const r = this.c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      this.w = r.width; this.h = r.height; this.dpr = dpr;
      this.c.width = Math.round(r.width * dpr); this.c.height = Math.round(r.height * dpr);
      this.R = Math.min(this.w, this.h) * this.o.radius;
      this.cx = this.w / 2; this.cy = this.h / 2;
      const cs = getComputedStyle(document.documentElement);
      this.accent = cs.getPropertyValue("--accent-rgb").trim() || "0,166,81";
      const h = (cs.getPropertyValue("--accent-2").trim() || "#2BC873").replace("#", "");
      this.accent2 = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
      this.paintBase();
      if (!this.visible) this.draw(0);
    }
    paintBase() { // esfera + borda + halo pré-renderizados (barato por frame)
      const b = document.createElement("canvas"); b.width = this.c.width; b.height = this.c.height;
      const g = b.getContext("2d"); g.scale(this.dpr, this.dpr);
      const { cx, cy, R } = this, A = this.accent;
      // Halo largo e anel espesso, como no vídeo (borda luminosa ~8% do raio + brilho externo ~25%)
      const halo = g.createRadialGradient(cx, cy, R * .97, cx, cy, R * 1.25);
      halo.addColorStop(0, `rgba(${this.accent2},.45)`); halo.addColorStop(.35, `rgba(${A},.22)`); halo.addColorStop(1, `rgba(${A},0)`);
      if (this.o.halo) { g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, R * 1.25, 0, 7); g.fill(); }
      const s = g.createRadialGradient(cx, cy - R * .25, R * .1, cx, cy, R);
      s.addColorStop(0, "#0f1d17"); s.addColorStop(this.o.halo ? .55 : .7, "#0b1410"); s.addColorStop(this.o.halo ? .8 : .94, this.o.halo ? "#0a2a1b" : "#06281a");
      if (this.o.halo) s.addColorStop(.9, `rgba(${A},.42)`);
      s.addColorStop(this.o.halo ? .96 : .99, `rgba(${A},${this.o.halo ? .95 : .22})`); s.addColorStop(1, this.o.halo ? `rgba(${this.accent2},.72)` : `rgba(${A},.3)`);
      g.fillStyle = s; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      this.base = b;
    }
    loop(t) {
      if (!this.visible) return;
      const dt = Math.min(50, t - (this.last || t)); this.last = t;
      if (!reduce) this.rot += dt * this.o.speed;
      this.draw(t);
      requestAnimationFrame((n) => this.loop(n));
    }
    draw(t) {
      const { ctx, cx, cy, R, dpr } = this;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);
      for (const s of this.stars) { ctx.globalAlpha = .25 + .35 * Math.abs(Math.sin(t / 900 + s[3])); ctx.fillStyle = "#fff"; ctx.fillRect(s[0] * this.w, s[1] * this.h, s[2], s[2]); }
      ctx.globalAlpha = 1;
      ctx.drawImage(this.base, 0, 0, this.w, this.h);
      const cr = Math.cos(this.rot), sr = Math.sin(this.rot), ct = Math.cos(this.tilt), stt = Math.sin(this.tilt);
      const P = this.pts, size = R * this.o.dot;
      const buckets = [[], [], [], []];
      for (let j = 0; j < P.length; j += 3) {
        const x = P[j], yv = P[j + 1], z = P[j + 2];
        const x1 = x * cr - z * sr, z1 = x * sr + z * cr;
        const y2 = yv * ct - z1 * stt, z2 = yv * stt + z1 * ct;
        if (z2 <= 0.02) continue;
        buckets[Math.min(3, (z2 * 4) | 0)].push(cx + x1 * R, cy - y2 * R, z2);
      }
      for (let b = 0; b < 4; b++) {
        const arr = buckets[b]; if (!arr.length) continue;
        ctx.globalAlpha = (.25 + b * .22) * this.o.alpha; ctx.fillStyle = "#e8edf2"; ctx.beginPath();
        for (let i = 0; i < arr.length; i += 3) { const r = size * (.55 + .45 * arr[i + 2]); ctx.moveTo(arr[i] + r, arr[i + 1]); ctx.arc(arr[i], arr[i + 1], r, 0, 6.283); }
        ctx.fill();
      }
      // Cidades do Japão: pontos de destaque pulsando
      const A = this.accent;
      this.jp.forEach(([x, yv, z], i) => {
        const x1 = x * cr - z * sr, z1 = x * sr + z * cr, y2 = yv * ct - z1 * stt, z2 = yv * stt + z1 * ct;
        if (z2 <= 0.05) return;
        const px = cx + x1 * R, py = cy - y2 * R, p = (Math.sin(t / 420 + i) + 1) / 2;
        ctx.globalAlpha = z2 * (.25 + .35 * p); ctx.fillStyle = `rgb(${A})`; ctx.beginPath(); ctx.arc(px, py, size * (2.4 + 2.6 * p), 0, 6.283); ctx.fill();
        ctx.globalAlpha = z2; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px, py, size * 1.15, 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (this.o.halo) { // luz vem de cima: metade inferior do globo se apaga no fundo, como no vídeo
        const f = ctx.createLinearGradient(0, cy - R * .05, 0, cy + R * .9);
        f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,.96)");
        ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = f; ctx.fillRect(0, cy - R * .05, this.w, this.h);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  }
  const globes = [];
  const initGlobes = () => {
    $$("canvas[data-globe]").forEach((c) => {
      const main = c.dataset.globe === "main";
      globes.push(new Globe(c, main
        ? { radius: .4, tilt: .42, speed: .00032, dot: .0125, halo: true, stars: 90, alpha: 1 }
        : { radius: .46, tilt: .5, speed: .00018, dot: .011, halo: false, stars: 0, alpha: .5 }));
    });
  };
  if (window.LAND_DOTS) initGlobes(); else addEventListener("load", initGlobes);

  /* Globo sobe e cresce conforme a seção entra (scroll-linked) */
  const stage = $("#globeStage");
  function updateGlobeRise() {
    if (!stage) return;
    const r = stage.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * .3)));
    const e = 1 - Math.pow(1 - p, 3);
    stage.style.setProperty("--rise", `${(1 - e) * 17}%`);
    stage.style.setProperty("--gs", (.78 + .22 * e).toFixed(3));
  }

  /* Inicialização dos indicadores e estado */
  const initInd = () => { moveInd(tabs, $(".is-active", tabs)); moveInd(sw, $(".is-active", sw)); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(initInd);
  addEventListener("resize", initInd);
  onScroll();
})();
