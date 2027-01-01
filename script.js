/* ==========================================================================
   ZxiruL (@Zi-exa) — Software Engineering Portfolio Motion Engine
   Pure Vanilla JS · Zero External Libraries
   ========================================================================== */

(() => {
  'use strict';

  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ========================================================================
     1. Damped Harmonic "Jelly" Physics Integrator
     ======================================================================== */
  const jellyMap = new WeakMap();

  function jelly(el, amp = 0.085, spread = 0.58) {
    if (!el || prefersReduced()) return;
    const prev = jellyMap.get(el);
    if (prev) cancelAnimationFrame(prev);

    const omega = 2 * Math.PI * 2.4;
    const zeta = 0.22;
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const start = performance.now();

    function step(now) {
      const t = (now - start) / 1000;
      const env = Math.exp(-zeta * omega * t);
      if (env < 0.008 || t > 1.15) {
        el.style.scale = '';
        jellyMap.delete(el);
        return;
      }
      const s = amp * env * Math.sin(wd * t);
      el.style.scale = `${(1 - s * spread).toFixed(4)} ${(1 + s).toFixed(4)}`;
      jellyMap.set(el, requestAnimationFrame(step));
    }

    jellyMap.set(el, requestAnimationFrame(step));
  }

  /* ========================================================================
     2. M3 Expressive Catmull-Rom Radial Shapes & Morph Generator
     ======================================================================== */
  const SHAPES = {
    flower:  [0.94, 0.78, 0.94, 0.78, 0.94, 0.78, 0.94, 0.78, 0.94, 0.78, 0.94, 0.78],
    clover:  [0.96, 0.96, 0.68, 0.96, 0.96, 0.68, 0.96, 0.96, 0.68, 0.96, 0.96, 0.68],
    burst:   [0.98, 0.72, 0.98, 0.72, 0.98, 0.72, 0.98, 0.72, 0.98, 0.72, 0.98, 0.72, 0.98, 0.72, 0.98, 0.72],
    scallop: [0.95, 0.83, 0.95, 0.83, 0.95, 0.83, 0.95, 0.83, 0.95, 0.83, 0.95, 0.83, 0.95, 0.83, 0.95, 0.83],
    squircle:[0.95, 0.88, 0.86, 0.88, 0.95, 0.88, 0.86, 0.88, 0.95, 0.88, 0.86, 0.88],
    star:    [0.98, 0.74, 0.98, 0.74, 0.98, 0.74, 0.98, 0.74, 0.98, 0.74],
    gem:     [0.96, 0.84, 0.96, 0.84, 0.96, 0.84, 0.96, 0.84],
    pill:    [0.96, 0.92, 0.82, 0.78, 0.82, 0.92, 0.96, 0.92, 0.82, 0.78, 0.82, 0.92],
    arch:    [0.94, 0.92, 0.90, 0.86, 0.90, 0.92, 0.94, 0.88, 0.82, 0.88],
    cookie:  [0.96, 0.82, 0.96, 0.82, 0.96, 0.82, 0.96, 0.82, 0.96, 0.82, 0.96, 0.82, 0.96, 0.82],
    cloud:   [0.95, 0.88, 0.76, 0.88, 0.95, 0.88, 0.76, 0.88, 0.95, 0.88, 0.76, 0.88],
    shield:  [0.96, 0.92, 0.84, 0.92, 0.96, 0.80, 0.96, 0.92, 0.84, 0.92]
  };

  function shapePath(radii, morphToCircle = 0, cx = 50, cy = 50, maxR = 46) {
    const n = radii.length;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const rNorm = radii[i] + (0.94 - radii[i]) * morphToCircle;
      const r = rNorm * maxR;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    let d = '';
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      if (i === 0) d += `M ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} `;
      d += `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)} `;
    }
    return d + 'Z';
  }

  function hydrateStaticBadges() {
    $$('.g-badge[data-shape]').forEach(badge => {
      if (badge.querySelector('.g-shape')) return;
      const key = badge.dataset.shape;
      const radii = SHAPES[key] || SHAPES.flower;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('class', 'g-shape');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', shapePath(radii));
      path.setAttribute('fill', 'currentColor');
      svg.appendChild(path);
      badge.prepend(svg);
    });
  }

  /* ========================================================================
     3. Toast Helper
     ======================================================================== */
  let toastTimer = null;
  function showToast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2300);
  }

  /* ========================================================================
     4. Multi-Page Liquid Sliding Top-Bar Pill + sessionStorage Arrival Glide
     ======================================================================== */
  function initNavPill() {
    const nav = $('#nav-pill');
    const lit = $('#pg-lit');
    const ink = $('#pg-ink');
    const links = $$('.pg-link', nav);
    if (!nav || !lit || !ink || !links.length) return;

    const currentPage = document.body.dataset.page || 'beranda';
    let activeIdx = Math.max(0, links.findIndex(l => (l.dataset.page || l.dataset.sec) === currentPage));
    let curL = 0, curR = 0;
    let startL = 0, startR = 0;
    let targetL = 0, targetR = 0;
    let animStart = 0;
    let durL = 220, durR = 220;
    let rafId = null;

    const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3.2);

    function measure(idx) {
      const el = links[idx] || links[0];
      const nr = nav.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      return { l: er.left - nr.left, r: er.right - nr.left };
    }

    function paint(l, r) {
      lit.style.setProperty('--l', `${l.toFixed(2)}px`);
      lit.style.setProperty('--r', `${r.toFixed(2)}px`);
      ink.style.setProperty('--l-in', `${Math.max(0, l - 4).toFixed(2)}px`);
      ink.style.setProperty('--r-in', `${Math.max(0, r - 4).toFixed(2)}px`);
    }

    function moveTo(idx, fast = false, immediate = false) {
      const m = measure(idx);
      if (immediate || prefersReduced()) {
        curL = targetL = m.l;
        curR = targetR = m.r;
        paint(curL, curR);
        return;
      }
      startL = curL;
      startR = curR;
      targetL = m.l;
      targetR = m.r;
      animStart = performance.now();
      const base = fast ? 200 : 480;
      const movingRight = targetR > startR;
      durR = movingRight ? base : base * 1.5;
      durL = movingRight ? base * 1.5 : base;

      if (rafId) cancelAnimationFrame(rafId);
      function tick(now) {
        const dt = now - animStart;
        curL = startL + (targetL - startL) * ease(dt / durL);
        curR = startR + (targetR - startR) * ease(dt / durR);
        paint(curL, curR);
        if (dt < Math.max(durL, durR)) {
          rafId = requestAnimationFrame(tick);
        } else {
          curL = targetL;
          curR = targetR;
          paint(curL, curR);
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    $$('#mobile-nav a').forEach(a => a.classList.toggle('active', (a.dataset.page || a.dataset.sec) === currentPage));
    $$('.dock-item[data-page]').forEach(a => a.classList.toggle('active', a.dataset.page === currentPage));

    links.forEach((link, idx) => {
      link.addEventListener('mouseenter', () => moveTo(idx, true));
      link.addEventListener('focus', () => moveTo(idx, true));
      link.addEventListener('click', () => {
        try { sessionStorage.setItem('rp-prev-tab', String(activeIdx)); } catch (_) {}
      });
    });

    nav.addEventListener('mouseleave', () => moveTo(activeIdx, true));
    window.addEventListener('resize', () => moveTo(activeIdx, true, true));

    const PAGE_FILES = ['index.html', 'profile.html', 'proyek.html', 'palet.html', 'kontak.html'];
    $$('a[href$=".html"]').forEach(a => {
      a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
        const href = a.getAttribute('href');
        if (!href) return;
        const targetIdx = PAGE_FILES.indexOf(href.split('/').pop());
        if (targetIdx === activeIdx) return;
        const dir = targetIdx !== -1 && targetIdx < activeIdx ? 'prev' : 'next';
        document.documentElement.dataset.navDir = dir;
        try {
          sessionStorage.setItem('rp-prev-tab', String(activeIdx));
          sessionStorage.setItem('rp-nav-dir', dir);
        } catch (_) {}
        if (!prefersReduced()) {
          e.preventDefault();
          document.body.classList.add(dir === 'prev' ? 'leaving-prev' : 'leaving-next');
          setTimeout(() => { window.location.href = href; }, 400);
        }
      });
    });

    function initialPlace() {
      let prevIdx = activeIdx;
      try {
        const stored = sessionStorage.getItem('rp-prev-tab');
        if (stored !== null) {
          const parsed = Number(stored);
          if (!Number.isNaN(parsed) && parsed >= 0 && parsed < links.length) prevIdx = parsed;
          sessionStorage.removeItem('rp-prev-tab');
        }
      } catch (_) {}

      if (prevIdx !== activeIdx && !prefersReduced()) {
        moveTo(prevIdx, true, true);
        requestAnimationFrame(() => moveTo(activeIdx, false, false));
      } else {
        moveTo(activeIdx, true, true);
      }
    }

    requestAnimationFrame(initialPlace);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => moveTo(activeIdx, true, true));
    }
  }

  /* ========================================================================
     5. Rotating Hero Accent Pill (Software Engineering Focus)
     ======================================================================== */
  function initHeroCycle() {
    const box = $('#hero-cycle');
    if (!box) return;
    const words = [
      'aplikasi mobile.',
      'sistem web.',
      'bot otomasi.',
      'tool desktop.',
      'software andal.'
    ];
    let idx = 0;
    let visible = true;

    function syncWidthFor(wordEl) {
      if (!wordEl) return;
      const cs = getComputedStyle(box);
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const w = Math.ceil(wordEl.offsetWidth + pad + 4);
      if (w > pad) box.style.width = `${w}px`;
    }

    function syncWidth() {
      syncWidthFor(box.querySelector('.ht-word:not(.out)'));
    }

    requestAnimationFrame(syncWidth);
    window.addEventListener('resize', syncWidth);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(syncWidth));
    }

    const io = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(box);

    setInterval(() => {
      if (!visible || document.hidden || prefersReduced()) return;
      const oldWord = box.querySelector('.ht-word');
      idx = (idx + 1) % words.length;
      const nextText = words[idx];

      // Measure target width silently without painting the new word yet
      const probe = document.createElement('span');
      probe.className = 'ht-word';
      probe.style.cssText = 'visibility:hidden;position:absolute;pointer-events:none;';
      probe.textContent = nextText;
      box.appendChild(probe);
      const cs = getComputedStyle(box);
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const targetW = Math.ceil(probe.offsetWidth + pad + 4);
      probe.remove();

      // Phase 1: Exit old word cleanly & start morphing pill width
      if (targetW > pad) box.style.width = `${targetW}px`;
      if (oldWord) oldWord.classList.add('out');

      // Phase 2: Only after old word is 100% gone, remove it & glide in new word
      setTimeout(() => {
        box.innerHTML = '';
        const nextEl = document.createElement('span');
        nextEl.className = 'ht-word in';
        nextEl.textContent = nextText;
        box.appendChild(nextEl);
        setTimeout(() => jelly(box, 0.018, 0.25), 180);
      }, 250);
    }, 3100);
  }

  /* ========================================================================
     6. Live Hero Widgets: Poster Clock, Today, Flowing 12-Wave Progress Ring
     ======================================================================== */
  function initHeroWidgets() {
    const hhEl = $('#clock-hh');
    const mmEl = $('#clock-mm');
    const ampmEl = $('#clock-ampm');
    const todayDay = $('#today-day');
    const todayMonth = $('#today-month');
    const todayNum = $('#today-num');
    const pctEl = $('#day-pct');
    const leftEl = $('#day-left');
    const trackPath = $('#wave-track');
    const fillPath = $('#wave-fill');

    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const mShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    const getGreetMeta = h => {
      if (h >= 5 && h < 11) {
        return {
          key: 'pagi',
          period: 'Pagi',
          ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M5.6 7.6l2.1 2.1M18.4 7.6l-2.1 2.1M4 17h16M7 17a5 5 0 0 1 10 0"/></svg>'
        };
      }
      if (h >= 11 && h < 15) {
        return {
          key: 'siang',
          period: 'Siang',
          ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>'
        };
      }
      if (h >= 15 && h < 18) {
        return {
          key: 'sore',
          period: 'Sore',
          ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10V4m0 6-2.5-2.5M12 10l2.5-2.5M4 18h16M7 18a5 5 0 0 1 10 0"/></svg>'
        };
      }
      return {
        key: 'malam',
        period: 'Malam',
        ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.4 6.4 0 0 0 10.5 10.5Z"/><path class="dw-star" d="M18.5 5.5v3M17 7h3"/></svg>'
      };
    };

    const CD_GLYPHS = {
      '0': '<rect x="11" y="10" width="42" height="94" rx="21"/>',
      '1': '<path d="M16 25 L33 11 V103 M16 103 H48"/>',
      '2': '<path d="M12 34 V26 C12 15 20 10 32 10 C44 10 52 16 52 27 C52 46 21 67 12 103 H53"/>',
      '3': '<path d="M13 26 C15 15 22 10 32 10 C44 10 52 16 52 27 V38 C52 49 44 55 31 55 H27 M31 55 C44 55 53 62 53 74 V86 C53 98 44 104 32 104 C21 104 14 98 12 89"/>',
      '4': '<path d="M44 103 V11 L11 73 H53"/>',
      '5': '<path d="M49 11 H17 L14 54 C19 49 25 47 33 47 C45 47 53 54 53 68 V85 C53 98 44 104 32 104 C21 104 14 98 12 89"/>',
      '6': '<path d="M48 20 C44 13 38 10 31 10 C19 10 11 18 11 33 V84 C11 97 20 104 32 104 C44 104 53 97 53 84 V69 C53 56 44 49 32 49 C20 49 12 56 12 68"/>',
      '7': '<path d="M12 11 H52 L24 103"/>',
      '8': '<rect x="13" y="10" width="38" height="44" rx="19"/><rect x="11" y="54" width="42" height="50" rx="21"/>',
      '9': '<path d="M16 94 C20 101 26 104 33 104 C45 104 53 96 53 81 V30 C53 17 44 10 32 10 C20 10 11 17 11 30 V45 C11 58 20 65 32 65 C44 65 52 58 52 46"/>'
    };

    const renderCondensedAmPm = label => {
      const first = label === 'PM'
        ? '<path d="M11 46 V9 H26 C33.5 9 37 14 37 21 C37 28 33.5 33 26 33 H11"/>'
        : '<path d="M7 46 L19 10 C20.2 6.8 23.8 6.8 25 10 L37 46 M12 34 H32"/>';
      const m = '<path d="M44 46 V10 C44 7.5 47.2 7.5 48.2 10 L58 34 L67.8 10 C68.8 7.5 72 7.5 72 10 V46"/>';
      return `<svg class="cd-ampm" viewBox="0 0 80 54" fill="none" stroke="currentColor" stroke-width="6.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${first}${m}</svg>`;
    };

    let prevHH = '', prevMM = '', prevAP = '';
    let prevDwHH = '', prevDwMM = '', prevDwAP = '';
    let prevGreetKey = '';
    let dayFrac = 0.6;

    function renderCondensedDigits(el, str, prev, cls) {
      if (!el || str === prev) return;
      el.setAttribute('aria-label', str);
      el.innerHTML = String(str).split('').map((ch, i) => {
        const g = CD_GLYPHS[ch];
        if (!g) return `<span>${ch}</span>`;
        const shouldRoll = !prev || prev[i] !== ch;
        const dd = (!prev ? 120 : 0) + i * 70;
        return `<svg class="cd-digit ${cls}${shouldRoll ? ' roll' : ''}" style="--dd:${dd}ms" viewBox="2.5 1.5 59 111" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="14.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g}</svg>`;
      }).join('');
    }

    function updateClock() {
      const now = new Date();
      const h24 = now.getHours();
      const ap = h24 >= 12 ? 'PM' : 'AM';
      const hh = String(h24 % 12 || 12).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');

      if (hhEl) {
        renderCondensedDigits(hhEl, hh, prevHH, 'hh');
        renderCondensedDigits(mmEl, mm, prevMM, 'mm');
        if (ampmEl && ap !== prevAP) {
          ampmEl.setAttribute('aria-label', ap);
          ampmEl.innerHTML = renderCondensedAmPm(ap);
        }
        prevHH = hh;
        prevMM = mm;
        prevAP = ap;
      }

      const dwHH = $('#dw-clock-hh');
      const dwMM = $('#dw-clock-mm');
      const dwAP = $('#dw-clock-ampm');
      if (dwHH) {
        renderCondensedDigits(dwHH, hh, prevDwHH, 'hh');
        renderCondensedDigits(dwMM, mm, prevDwMM, 'mm');
        if (dwAP && ap !== prevDwAP) {
          dwAP.setAttribute('aria-label', ap);
          dwAP.innerHTML = renderCondensedAmPm(ap);
        }
        prevDwHH = hh;
        prevDwMM = mm;
        prevDwAP = ap;
      }

      const greetPeriod = $('#dw-greet-period');
      const greetIco = $('#dw-greet-ico');
      const greetSvg = $('#dw-greet-svg');
      const greetDate = $('#dw-greet-date');
      if (greetPeriod || greetIco || greetDate) {
        const gm = getGreetMeta(h24);
        if (gm.key !== prevGreetKey) {
          if (greetPeriod) greetPeriod.textContent = gm.period;
          if (greetIco) greetIco.dataset.period = gm.key;
          if (greetSvg) greetSvg.innerHTML = gm.ico;
          prevGreetKey = gm.key;
        }
        if (greetDate) greetDate.textContent = `${days[now.getDay()]}, ${now.getDate()} ${mShort[now.getMonth()]}`;
      }

      const dayName = days[now.getDay()].toUpperCase();
      const monthStr = `${months[now.getMonth()]} ${now.getFullYear()}`;
      const dateStr = String(now.getDate());
      if (todayDay) todayDay.textContent = dayName;
      if (todayMonth) todayMonth.textContent = monthStr;
      if (todayNum) todayNum.textContent = dateStr;

      const dwDay = $('#dw-today-day');
      const dwMonth = $('#dw-today-month');
      const dwNum = $('#dw-today-num');
      if (dwDay) dwDay.textContent = dayName;
      if (dwMonth) dwMonth.textContent = monthStr;
      if (dwNum) dwNum.textContent = dateStr;

      const minsPassed = now.getHours() * 60 + now.getMinutes();
      dayFrac = Math.max(0.04, minsPassed / 1440);
      const pct = Math.round(dayFrac * 100);
      const minsLeft = 1440 - minsPassed;
      const hLeft = Math.floor(minsLeft / 60);
      const mLeft = minsLeft % 60;
      if (pctEl) pctEl.textContent = `${pct}% hari ini`;
      if (leftEl) leftEl.textContent = `${hLeft}j ${mLeft}m tersisa`;

      const dwPct = $('#dw-day-pct');
      const dwBar = $('#dw-day-bar');
      if (dwPct) dwPct.textContent = `${pct}%`;
      if (dwBar) dwBar.style.width = `${pct}%`;
    }

    updateClock();
    setInterval(updateClock, 15000);
    window.addEventListener('rp:dw-ready', () => {
      prevDwHH = '';
      prevDwMM = '';
      prevDwAP = '';
      prevGreetKey = '';
      updateClock();
    });

    if (trackPath && fillPath) {
      let phase = 0;
      let fillEase = 0;
      let ringVisible = true;
      let ringRaf = null;
      let lastRingTs = 0;
      const cx = 40, cy = 40, baseR = 30, amp = 2.6, waves = 12;

      function buildWavyArc(fraction, ph) {
        const steps = 48;
        const maxSteps = Math.max(2, Math.round(steps * fraction));
        let d = '';
        for (let i = 0; i <= maxSteps; i++) {
          const t = i / steps;
          const angle = t * Math.PI * 2 - Math.PI / 2;
          const r = baseR + Math.sin(t * Math.PI * 2 * waves + ph) * amp;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          d += (i === 0 ? 'M ' : 'L ') + `${x.toFixed(1)} ${y.toFixed(1)} `;
        }
        return d;
      }

      function animRing(now) {
        if (!ringVisible || document.hidden) {
          ringRaf = null;
          return;
        }
        if (now - lastRingTs >= 32) {
          lastRingTs = now;
          if (!prefersReduced()) phase -= 0.08;
          fillEase += (dayFrac - fillEase) * 0.14;
          trackPath.setAttribute('d', buildWavyArc(1, phase * 0.5) + 'Z');
          fillPath.setAttribute('d', buildWavyArc(fillEase, phase));
        }
        ringRaf = requestAnimationFrame(animRing);
      }

      function kickRing() {
        if (ringVisible && !document.hidden && !ringRaf) {
          ringRaf = requestAnimationFrame(animRing);
        }
      }

      const ringIo = new IntersectionObserver(e => {
        ringVisible = e[0]?.isIntersecting ?? true;
        kickRing();
      }, { root: $('#win-body') || null });
      ringIo.observe(trackPath.parentElement);
      document.addEventListener('visibilitychange', kickRing);
      kickRing();
    }

    $$('[data-count]').forEach(el => {
      const target = Number(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || '';
      if (prefersReduced()) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const start = performance.now();
      const dur = 950;
      function step(now) {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });

    setTimeout(() => {
      $$('.w-card').forEach((card, i) => {
        setTimeout(() => jelly(card, 0.045, 0.5), i * 85);
      });
    }, 360);
  }

  /* ========================================================================
     7. Split-Word Scroll Headings, Reveal Observer & Scroll-Linked Settle
     ======================================================================== */
  function initScrollChoreography() {
    const splitTargets = new Set([
      ...$$('[data-split]'),
      ...$$('.hero-title .ht-line'),
      ...$$('.page-hero h1.display')
    ]);

    splitTargets.forEach(heading => {
      if (heading.dataset.didSplit) return;
      heading.dataset.didSplit = '1';
      const text = heading.textContent.trim();
      if (!text) return;
      const words = text.split(/\s+/);
      heading.innerHTML = '';
      words.forEach((word, i) => {
        const sp = document.createElement('span');
        sp.className = 'wd';
        sp.textContent = word;
        sp.style.setProperty('--wd-d', `${65 + i * 48}ms`);
        sp.style.setProperty('--tilt', `${(i % 2 === 0 ? -1 : 1) * (3 + (i % 4))}deg`);
        heading.appendChild(sp);
        if (i < words.length - 1) heading.appendChild(document.createTextNode(' '));
      });
    });

    const heroCycle = $('#hero-cycle');
    if (heroCycle && !prefersReduced()) heroCycle.classList.add('pill-pop');

    const winBody = $('#win-body');
    const staggerSel = '.w-card, .gate-card, .repo-card, .eco-col, .ff-term, .tl-item, .pal-tile, .sb-card, .pad, .notif-card, .term, .acc, .roles-card, .sim-card, .spring-stage, .win-foot';
    const staggerEls = $$(staggerSel).filter(el => !el.hasAttribute('data-rise'));
    const parentCounts = new WeakMap();
    staggerEls.forEach(el => {
      const parent = el.parentElement || document.body;
      const idx = parentCounts.get(parent) || 0;
      parentCounts.set(parent, idx + 1);
      el.classList.add('stagger-item');
      el.style.setProperty('--sd', `${45 + (idx % 5) * 38}ms`);
    });

    if (prefersReduced()) {
      $$('[data-rise]').forEach(el => el.classList.add('in'));
      staggerEls.forEach(el => el.classList.add('stagger-in'));
      $$('.wd').forEach(w => w.classList.add('in'));
      return;
    }

    const revealObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const t = entry.target;
        t.classList.add(t.classList.contains('stagger-item') ? 'stagger-in' : 'in');
        revealObs.unobserve(t);
      });
    }, { root: winBody || null, rootMargin: '0px 0px -3% 0px', threshold: 0.02 });

    $$('[data-rise]').forEach(el => revealObs.observe(el));
    staggerEls.forEach(el => revealObs.observe(el));

    // Trigger above-the-fold split headings & visible items on initial open; below-the-fold reveals on scroll
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const boxRect = winBody ? winBody.getBoundingClientRect() : { top: 0, bottom: window.innerHeight || 900 };
      splitTargets.forEach(h => {
        if (!h.closest('[data-rise]')) {
          const r = h.getBoundingClientRect();
          if (r.top < boxRect.bottom - 10) h.classList.add('in');
          else revealObs.observe(h);
        }
      });
      $$('[data-rise]').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < boxRect.bottom - 12 && r.bottom > boxRect.top) {
          el.classList.add('in');
          revealObs.unobserve(el);
        }
      });
      staggerEls.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < boxRect.bottom - 12 && r.bottom > boxRect.top) {
          el.classList.add('stagger-in');
          revealObs.unobserve(el);
        }
      });
      const activeDock = $('.dock-item.active');
      if (activeDock) setTimeout(() => jelly(activeDock, 0.1, 0.55), 220);
    }));
  }

  /* ========================================================================
     8. Keahlian Page: 18 Tech Stack Skills from github.com/Zi-exa
     ======================================================================== */
  const ECO_DATA = [
    {
      title: 'Web & Backend',
      count: '06',
      items: [
        { name: 'PHP 8.4 & Laravel 13', desc: 'Aplikasi web bisnis & tracking retur (track-resi)', shape: 'flower', move: 'jolt', icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
        { name: 'TypeScript & Node.js', desc: 'Workspace aplikasi, bot Baileys & layanan asinkron', shape: 'clover', move: 'slide', icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 10h4M9 10v6M14 14.5c0 1 .8 1.5 2 1.5s2-.5 2-1.5-.8-1.5-2-1.5-2-.5-2-1.5.8-1.5 2-1.5 2 .5 2 1.5"/>' },
        { name: 'Supabase & PostgreSQL', desc: 'Edge Functions, snapshot polling & antrean notifikasi', shape: 'squircle', move: 'fill', icon: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>' },
        { name: 'Moodle & REST API', desc: 'Integrasi data tugas, kuis, jadwal & presensi SUNAN', shape: 'scallop', move: 'point', icon: '<path d="M4 12h16M14 6l6 6-6 6"/>' },
        { name: 'PhpSpreadsheet & Data', desc: 'Impor multi-jalur .xlsx/.csv Seller Center & verifikasi', shape: 'shield', move: 'beat', icon: '<path d="M4 14v-4M8 18V6M12 20V4M16 17V7M20 14v-4"/>' },
        { name: 'Docker & Vite', desc: 'Kontainerisasi layanan Laravel & bundling aset cepat', shape: 'gem', move: 'spin', icon: '<rect x="3" y="10" width="5" height="5" rx="1"/><rect x="9.5" y="10" width="5" height="5" rx="1"/><rect x="16" y="10" width="5" height="5" rx="1"/><rect x="9.5" y="4" width="5" height="5" rx="1"/><path d="M3 18h18"/>' }
      ]
    },
    {
      title: 'Mobile & Otomasi',
      count: '06',
      items: [
        { name: 'Expo & React Native', desc: 'Aplikasi Android SUNAN Notifier dengan EAS Update', shape: 'burst', move: 'spin', icon: '<circle cx="12" cy="12" r="2.2"/><ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)"/>' },
        { name: 'FCM & Expo Push', desc: 'Notifikasi deadline H-1/hari-H, quiet hours WIB & retry', shape: 'cookie', move: 'ring', icon: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' },
        { name: 'Kotlin & Label Printer', desc: 'Integrasi cetak label thermal (LabelPrinter420B)', shape: 'pill', move: 'rise', icon: '<rect x="6" y="3" width="12" height="5" rx="1"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M8 16v5h8v-5"/>' },
        { name: 'Baileys WhatsApp Bot', desc: 'Bridge grup WA Lekto lengkap dengan Pino & Sharp', shape: 'star', move: 'snap', icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
        { name: 'Python & Selenium', desc: 'Otomasi headless Chromium, kompresi media & tooling', shape: 'cloud', move: 'glow', icon: '<path d="M13 2L3 14h7l-1 8 10-12h-7z"/>' },
        { name: 'GitHub Releases & APK', desc: 'Distribusi manifest update & rilis APK publik otomatis', shape: 'arch', move: 'plug', icon: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="12" r="2.5"/><path d="M8.5 12h7M14 9l3 3-3 3"/>' }
      ]
    },
    {
      title: 'Desktop, UI & Tooling',
      count: '06',
      items: [
        { name: 'HTML, CSS & GLSL', desc: 'Antarmuka web responsif, tema Zen Browser & shader', shape: 'gem', move: 'twinkle', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z"/>' },
        { name: 'Komorebi & YASB', desc: 'Tiling window manager & status bar kustom Windows 11', shape: 'flower', move: 'tap', icon: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>' },
        { name: 'PowerShell & Context Menu', desc: 'Integrasi skrip klik kanan Windows (kompres-file)', shape: 'burst', move: 'jolt', icon: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>' },
        { name: 'Starship, WHKD & CAVA', desc: 'Prompt terminal, hotkey daemon & visualizer audio', shape: 'scallop', move: 'jelly', icon: '<path d="M3 12h4l3-7 4 14 3-7h4"/>' },
        { name: 'VS Code Catppuccin Rice', desc: 'Tema island Catppuccin Mocha & FlowLauncher', shape: 'clover', move: 'write', icon: '<path d="M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z"/>' },
        { name: 'Git Submodules & PRD', desc: 'Manajemen monorepo/submodule & dokumentasi teknis', shape: 'shield', move: 'nudge', icon: '<path d="M4 6h16M4 12h10M4 18h14"/>' }
      ]
    }
  ];

  function renderEco() {
    const grid = $('#eco-grid');
    if (!grid) return;
    grid.innerHTML = ECO_DATA.map((col, ci) => `
      <div class="eco-col" data-rise style="--d:${ci * 85}ms;">
        <div class="eco-title">
          <span>${col.title}</span>
          <span class="eco-count mono">${col.count}</span>
        </div>
        ${col.items.map(item => `
          <button type="button" class="eco-row" data-skill="${item.name}">
            <span class="g-badge" data-shape="${item.shape}">
              <svg class="gm" data-move="${item.move}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                ${item.icon}
              </svg>
            </span>
            <span class="eco-row-copy">
              <strong>${item.name}</strong>
              <span>${item.desc}</span>
            </span>
          </button>
        `).join('')}
      </div>
    `).join('');

    hydrateStaticBadges();

    $$('.eco-row', grid).forEach(row => {
      row.addEventListener('click', () => {
        jelly(row, 0.05, 0.5);
        playSynthTone(520 + Math.random() * 260, 'sine', 0.14);
        showToast(`${row.dataset.skill} — stack Zi-exa`);
      });
    });
  }

  /* ========================================================================
     9. Proyek Page: Zi-exa Case Study Modal & Full 12 GitHub Repo Catalog
     ======================================================================== */
  const PROJECTS = {
    sunan: {
      tag: 'Okt 2026 · Mobile & Backend · ★ 2',
      title: 'SUNAN Notifier (Workspace + Mobile + Releases)',
      img: 'assets/project_sunan.jpg',
      repo: 'https://github.com/Zi-exa/sunan-notifier-workspace',
      desc: 'Ekosistem aplikasi mobile tidak resmi untuk mahasiswa UMK guna memantau tugas, kuis, deadline, kalender akademik, dan presensi dari SUNAN UMK. Menggabungkan aplikasi Expo React Native (git submodule) dengan Supabase Edge Functions & PostgreSQL untuk snapshot polling, antrean notifikasi FCM/Expo Push, dukungan quiet hours WIB, push retry, serta rilis APK otomatis di GitHub Releases.',
      metrics: [
        { val: '2 ★', label: 'GitHub Stars' },
        { val: '3 Repo', label: 'Workspace · Mobile · APK' },
        { val: 'WIB', label: 'Quiet Hours & Auto-Poll' }
      ],
      tech: ['TypeScript', 'Expo React Native', 'Supabase', 'PostgreSQL', 'FCM / Expo Push', 'Moodle Web Services']
    },
    lekto: {
      tag: 'Des 2026 · Bot & Automation',
      title: 'Lekto — WA Muse Bridge',
      img: 'assets/project_lekto.jpg',
      repo: 'https://github.com/Zi-exa/wa-muse-bridge',
      desc: 'Bot asisten grup WhatsApp ("Lekto") yang menjembatani pesan dan dokumen dari grup WhatsApp ke akun Muse. Dilengkapi skill bawaan untuk meringkas dokumen (ringkas-file) serta humanisasi teks (humanisasi-file), dan mendukung 2 mode eksekusi: otomasi browser headless Chromium (Python/Selenium) maupun Muse Code CLI.',
      metrics: [
        { val: '2 Mode', label: 'Headless Chromium & CLI' },
        { val: '2 Skill', label: 'Ringkas & Humanisasi File' },
        { val: 'Baileys', label: 'Multi-Device WA Socket' }
      ],
      tech: ['JavaScript', 'Node.js >=18', 'Baileys', 'Pino & Sharp', 'Python & Selenium']
    },
    trackresi: {
      tag: 'Des 2026 · Full-Stack Web',
      title: 'ReturnTrack — Sistem Tracking Retur Emza Store',
      img: 'assets/project_trackresi.jpg',
      repo: 'https://github.com/Zi-exa/track-resi',
      desc: 'Aplikasi web berbasis PHP 8.4 & Laravel 13 untuk mencatat, memantau, dan memverifikasi paket retur TikTok Shop pada Emza Store. Mendukung impor dua jalur ekspor Seller Center (.xlsx/.csv via PhpSpreadsheet), pemindaian barcode maupun cek resi manual, pemantauan paket terlambat/hilang, serta tiket pelaporan kurir dalam kontainer Docker.',
      metrics: [
        { val: '2 Jalur', label: 'Impor XLSX/CSV Seller' },
        { val: 'Barcode', label: 'Scan & Cek Resi Instan' },
        { val: 'Docker', label: 'Laravel 13 + Vite' }
      ],
      tech: ['PHP 8.4', 'Laravel 13', 'PhpSpreadsheet', 'Vite', 'Docker Compose']
    },
    dotfiles: {
      tag: 'Mar 2026 · Desktop & Tooling',
      title: 'Windows 11 Dotfiles & Kompres File',
      img: 'assets/project_dotfiles.jpg',
      repo: 'https://github.com/Zi-exa/dotfiles',
      desc: 'Konfigurasi personal Windows 11 Pro bergaya tiling window manager menggunakan Komorebi, YASB status bar, Starship prompt, WHKD hotkey daemon, FlowLauncher, Fastfetch, dan CAVA — dilengkapi tema pendamping VS Code Catppuccin Mocha & Zen Browser, serta utilitas Python (kompres-file) untuk kompresi video dan foto langsung dari Windows Context Menu.',
      metrics: [
        { val: '88% CSS', label: '+ 8.7% GLSL & PowerShell' },
        { val: '1-Klik', label: 'Kompresi Context Menu' },
        { val: '4 Repo', label: 'Dotfiles · Kompres · Tema' }
      ],
      tech: ['CSS & GLSL', 'PowerShell', 'Python', 'Komorebi & YASB', 'Starship', 'Catppuccin Mocha']
    }
  };

  const GITHUB_REPOS = [
    {
      name: 'wa-muse-bridge',
      title: 'Lekto — WA Muse Bridge',
      cat: 'bot',
      desc: 'Bot asisten grup WhatsApp ke Muse (Chromium/CLI).',
      detail: 'Bot grup WhatsApp berbasis Node.js & Baileys yang menghubungkan pesan dan berkas ke Muse, lengkap dengan skill ringkas-file dan humanisasi-file.',
      lang: 'JavaScript', color: '#f1e05a', updated: 'Des 2026', stars: 0,
      img: 'assets/project_lekto.jpg',
      metrics: [
        { val: 'Baileys', label: 'WA Bridge Engine' },
        { val: 'Node + Py', label: 'Skill Pipeline' },
        { val: 'Aktif', label: 'Des 2026' }
      ],
      tech: ['Node.js', 'Baileys', 'Python', 'Selenium'],
      url: 'https://github.com/Zi-exa/wa-muse-bridge'
    },
    {
      name: 'track-resi',
      title: 'ReturnTrack — Emza Store',
      cat: 'web',
      desc: 'Web Laravel untuk tracking & scan retur TikTok Shop.',
      detail: 'Aplikasi web Laravel 13 untuk mencatat dan memverifikasi paket retur Emza Store lewat impor XLSX/CSV Seller Center dan scan barcode.',
      lang: 'PHP', color: '#8993be', updated: 'Des 2026', stars: 0,
      img: 'assets/project_trackresi.jpg',
      metrics: [
        { val: 'Laravel 13', label: 'PHP 8.4 + Docker' },
        { val: '2 Jalur', label: 'Impor XLSX / CSV' },
        { val: 'Barcode', label: 'Verifikasi Scan' }
      ],
      tech: ['PHP 8.4', 'Laravel 13', 'PhpSpreadsheet', 'Docker'],
      url: 'https://github.com/Zi-exa/track-resi'
    },
    {
      name: 'sunan-notifier-workspace',
      title: 'SUNAN Notifier Workspace',
      cat: 'mobile',
      desc: 'Workspace aplikasi notifikasi tugas & presensi UMK.',
      detail: 'Workspace utama SUNAN Notifier yang menggabungkan submodule aplikasi mobile, Supabase Edge Functions + PostgreSQL, dan halaman unduh web.',
      lang: 'TypeScript', color: '#3178c6', updated: 'Okt 2026', stars: 2,
      img: 'assets/project_sunan.jpg',
      metrics: [
        { val: '★ 2', label: 'GitHub Stars' },
        { val: 'Supabase', label: 'Edge + Postgres' },
        { val: 'FCM Push', label: 'Quiet Hours WIB' }
      ],
      tech: ['TypeScript', 'Expo RN', 'Supabase', 'FCM Push'],
      url: 'https://github.com/Zi-exa/sunan-notifier-workspace',
      demoUrl: 'https://github.com/Zi-exa/sunan-notifier-releases/releases',
      demoLabel: 'Unduh APK ↗'
    },
    {
      name: 'sunan-notifier-mobile',
      title: 'SUNAN Notifier Mobile',
      cat: 'mobile',
      desc: 'Aplikasi mobile pengingat tugas, kuis & presensi UMK.',
      detail: 'Aplikasi mobile Expo React Native untuk pengingat tugas baru, deadline H-1/hari-H, dan presensi SUNAN UMK dengan dukungan quiet hours WIB.',
      lang: 'TypeScript', color: '#3178c6', updated: 'Okt 2026', stars: 0,
      img: 'assets/project_sunan.jpg',
      metrics: [
        { val: 'Expo RN', label: 'Android Native' },
        { val: 'H-1 / H-0', label: 'Alarm Deadline' },
        { val: 'EAS', label: 'OTA Update' }
      ],
      tech: ['TypeScript', 'Expo', 'React Native', 'EAS Update'],
      url: 'https://github.com/Zi-exa/sunan-notifier-mobile',
      demoUrl: 'https://github.com/Zi-exa/sunan-notifier-releases/releases',
      demoLabel: 'Rilis APK ↗'
    },
    {
      name: 'sunan-notifier-releases',
      title: 'SUNAN Notifier Releases',
      cat: 'mobile',
      desc: 'Rilis APK publik & manifest update SUNAN Notifier.',
      detail: 'Kanal distribusi file APK dan manifest pembaruan otomatis aplikasi SUNAN Notifier melalui GitHub Releases.',
      lang: 'Releases', color: '#83d2e3', updated: 'Okt 2026', stars: 0,
      img: 'assets/project_chronos.jpg',
      metrics: [
        { val: 'APK', label: 'Distribusi Publik' },
        { val: 'JSON', label: 'Manifest Update' },
        { val: 'GitHub', label: 'Releases CDN' }
      ],
      tech: ['GitHub Releases', 'Android APK', 'JSON Manifest'],
      url: 'https://github.com/Zi-exa/sunan-notifier-releases',
      demoUrl: 'https://github.com/Zi-exa/sunan-notifier-releases/releases',
      demoLabel: 'Unduh Rilis APK ↗'
    },
    {
      name: 'LabelPrinter420B',
      title: 'LabelPrinter420B',
      cat: 'desktop',
      desc: 'Utilitas cetak label printer thermal 420B (Kotlin).',
      detail: 'Utilitas berbasis Kotlin untuk mengelola dan mencetak label pengiriman pada printer thermal seri 420B.',
      lang: 'Kotlin', color: '#a97bff', updated: 'Sep 2026', stars: 0,
      img: 'assets/project_veritas.jpg',
      metrics: [
        { val: 'Kotlin', label: 'Bahasa Utama' },
        { val: '420B', label: 'Thermal Printer' },
        { val: 'Logistik', label: 'Cetak Resi Cepat' }
      ],
      tech: ['Kotlin', 'Thermal 420B', 'Print Utility'],
      url: 'https://github.com/Zi-exa/LabelPrinter420B'
    },
    {
      name: 'perumahan-karya-barokah-sejahtera',
      title: 'PT Karya Barokah Sejahtera',
      cat: 'web',
      desc: 'Website profil & katalog perumahan.',
      detail: 'Website profil dan katalog properti PT Karya Barokah Sejahtera yang menampilkan tipe unit, lokasi, dan kontak pemasaran.',
      lang: 'HTML', color: '#e34c26', updated: 'Mei 2026', stars: 0,
      img: 'assets/project_nexus.jpg',
      metrics: [
        { val: 'Web', label: 'Company Profile' },
        { val: 'Katalog', label: 'Tipe Unit Properti' },
        { val: 'Responsif', label: 'Mobile & Desktop' }
      ],
      tech: ['HTML5', 'CSS3', 'Responsive Web'],
      url: 'https://github.com/Zi-exa/perumahan-karya-barokah-sejahtera'
    },
    {
      name: 'shopeehunter-docs',
      title: 'ShopeeHunter Docs',
      cat: 'bot',
      desc: 'Dokumentasi & baseline implementasi ShopeeHunter.',
      detail: 'Dokumentasi arsitektur dan baseline implementasi awal proyek ShopeeHunter berbasis Python.',
      lang: 'Python', color: '#3572a5', updated: 'Mei 2026', stars: 0,
      img: 'assets/project_chronos.jpg',
      metrics: [
        { val: 'Python', label: 'Otomasi & Riset' },
        { val: 'Docs', label: 'Arsitektur Baseline' },
        { val: 'Mei 2026', label: 'Iterasi Awal' }
      ],
      tech: ['Python', 'Docs', 'Baseline'],
      url: 'https://github.com/Zi-exa/shopeehunter-docs'
    },
    {
      name: 'dotfiles',
      title: 'Windows 11 Dotfiles',
      cat: 'desktop',
      desc: 'Setup rice Windows 11: Komorebi, YASB & Starship.',
      detail: 'Konfigurasi personal Windows 11 Pro bergaya tiling WM menggunakan Komorebi, YASB, Starship, WHKD, FlowLauncher, dan CAVA.',
      lang: 'CSS', color: '#66c2a5', updated: 'Mar 2026', stars: 0,
      img: 'assets/project_dotfiles.jpg',
      metrics: [
        { val: 'Win 11', label: 'Tiling WM Setup' },
        { val: 'CSS/GLSL', label: 'YASB + Shader' },
        { val: '6 Tools', label: 'Komorebi · Starship' }
      ],
      tech: ['CSS', 'GLSL', 'PowerShell', 'Komorebi'],
      url: 'https://github.com/Zi-exa/dotfiles'
    },
    {
      name: 'kompres-file',
      title: 'Kompres File',
      cat: 'desktop',
      desc: 'Kompresi video & foto via klik kanan Windows.',
      detail: 'Tool Python ringan untuk mengompresi video dan foto langsung dari Windows Context Menu tanpa aplikasi berat.',
      lang: 'Python', color: '#3572a5', updated: 'Mar 2026', stars: 0,
      img: 'assets/project_veritas.jpg',
      metrics: [
        { val: '1-Klik', label: 'Context Menu' },
        { val: 'Python', label: 'Media CLI' },
        { val: 'Foto/Vid', label: 'Kompresi Ringan' }
      ],
      tech: ['Python', 'Context Menu', 'Media CLI'],
      url: 'https://github.com/Zi-exa/kompres-file'
    },
    {
      name: 'vscode-island-catputtcin-mocca',
      title: 'VS Code Catppuccin Mocha',
      cat: 'desktop',
      desc: 'Tema & tata letak VS Code Island Catppuccin Mocha.',
      detail: 'Kustomisasi layout island dan skema warna Catppuccin Mocha untuk Visual Studio Code.',
      lang: 'Theme', color: '#b3d0a8', updated: 'Mar 2026', stars: 0,
      img: 'assets/project_nexus.jpg',
      metrics: [
        { val: 'VS Code', label: 'Island Layout' },
        { val: 'Mocha', label: 'Catppuccin Theme' },
        { val: 'Custom UI', label: 'Minimalist Rice' }
      ],
      tech: ['VS Code', 'Catppuccin Mocha', 'Custom UI'],
      url: 'https://github.com/Zi-exa/vscode-island-catputtcin-mocca'
    },
    {
      name: 'zen-browser',
      title: 'Zen Browser CSS',
      cat: 'desktop',
      desc: 'Tema minimalis userChrome CSS untuk Zen Browser.',
      detail: 'Kustomisasi userChrome CSS agar tampilan Zen Browser selaras dengan desktop minimalis dan tema Catppuccin.',
      lang: 'CSS', color: '#66c2a5', updated: 'Mar 2026', stars: 0,
      img: 'assets/project_dotfiles.jpg',
      metrics: [
        { val: 'Zen', label: 'userChrome CSS' },
        { val: 'Minimal', label: 'Chrome Ringkas' },
        { val: 'Synced', label: 'Selaras Dotfiles' }
      ],
      tech: ['CSS', 'Zen Browser', 'userChrome'],
      url: 'https://github.com/Zi-exa/zen-browser'
    }
  ];

  const GH_OWNER = 'Zi-exa';
  const MONTHS_ID_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const modalActivityStore = { repoActivity: {}, events: [], loaded: false, loadPromise: null };
  const repoCommitsCache = new Map();
  let modalActivitySeq = 0;

  const REPO_ICONS = {
    bot:      '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16.5h6"/>',
    package:  '<path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
    bell:     '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    phone:    '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    printer:  '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    home:     '<path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20z"/><path d="M9 21.5V13h6v8.5"/>',
    radar:    '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/><path d="M11 8v6M8 11h6"/>',
    layout:   '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>',
    compress: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>',
    palette:  '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="14.5" cy="9" r="1.2" fill="currentColor"/><circle cx="15.5" cy="13.5" r="1.2" fill="currentColor"/>',
    browser:  '<circle cx="12" cy="12" r="9"/><polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2"/>',
    star:     '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    zap:      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    code:     '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    clock:    '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    layers:   '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    commit:   '<circle cx="12" cy="12" r="3"/><path d="M3 12h6M15 12h6"/>'
  };

  const REPO_VISUALS = {
    'wa-muse-bridge':                   { icon: 'bot',      shape: 'clover',   mIcons: ['bot', 'zap', 'clock'] },
    'track-resi':                       { icon: 'package',  shape: 'squircle', mIcons: ['layers', 'package', 'zap'] },
    'sunan-notifier-workspace':         { icon: 'bell',     shape: 'flower',   mIcons: ['star', 'layers', 'bell'] },
    'sunan-notifier-mobile':            { icon: 'phone',    shape: 'arch',     mIcons: ['phone', 'clock', 'zap'] },
    'sunan-notifier-releases':          { icon: 'download', shape: 'scallop',  mIcons: ['download', 'code', 'layers'] },
    'LabelPrinter420B':                 { icon: 'printer',  shape: 'gem',      mIcons: ['code', 'printer', 'package'] },
    'perumahan-karya-barokah-sejahtera':{ icon: 'home',     shape: 'cookie',   mIcons: ['browser', 'home', 'phone'] },
    'shopeehunter-docs':                { icon: 'radar',    shape: 'burst',    mIcons: ['code', 'radar', 'clock'] },
    'dotfiles':                         { icon: 'layout',   shape: 'cloud',    mIcons: ['layout', 'palette', 'layers'] },
    'kompres-file':                     { icon: 'compress', shape: 'pill',     mIcons: ['zap', 'code', 'compress'] },
    'vscode-island-catputtcin-mocca':   { icon: 'palette',  shape: 'star',     mIcons: ['code', 'palette', 'layout'] },
    'zen-browser':                      { icon: 'browser',  shape: 'shield',   mIcons: ['browser', 'palette', 'layers'] }
  };

  const CAT_LABELS = { mobile: 'Mobile', web: 'Web', bot: 'Bot & AI', desktop: 'Desktop' };

  function getRepoVisual(repo) {
    if (repo?.name && REPO_VISUALS[repo.name]) return REPO_VISUALS[repo.name];
    const catMap = {
      mobile:  { icon: 'phone',   shape: 'flower',   mIcons: ['phone', 'zap', 'clock'] },
      web:     { icon: 'browser', shape: 'squircle', mIcons: ['layers', 'browser', 'zap'] },
      bot:     { icon: 'bot',     shape: 'clover',   mIcons: ['bot', 'zap', 'clock'] },
      desktop: { icon: 'layout',  shape: 'cloud',    mIcons: ['layout', 'code', 'layers'] }
    };
    return catMap[repo?.cat] || { icon: 'code', shape: 'squircle', mIcons: ['code', 'layers', 'clock'] };
  }

  function renderEmblemSvg(shapeName, iconKey) {
    const radii = SHAPES[shapeName] || SHAPES.squircle;
    const ico = REPO_ICONS[iconKey] || REPO_ICONS.code;
    return `
      <svg class="emblem-bg" viewBox="0 0 100 100" aria-hidden="true"><path d="${shapePath(radii)}" fill="currentColor"/></svg>
      <svg class="emblem-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ico}</svg>
    `;
  }

  function escModalHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function fmtModalRelTime(iso) {
    if (!iso) return '';
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return String(iso);
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Baru saja';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m lalu`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j lalu`;
    const days = Math.floor(diffSec / 86400);
    if (days < 30) return `${days}h lalu`;
    const d = new Date(ts);
    return `${d.getDate()} ${MONTHS_ID_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  }

  function ensureModalActivityStore() {
    if (modalActivityStore.loaded) return Promise.resolve(modalActivityStore);
    if (!modalActivityStore.loadPromise) {
      modalActivityStore.loadPromise = fetch('./activity.json', { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (data && typeof data === 'object') {
            if (data.repoActivity && typeof data.repoActivity === 'object') {
              modalActivityStore.repoActivity = { ...modalActivityStore.repoActivity, ...data.repoActivity };
            }
            if (Array.isArray(data.events) && data.events.length) {
              modalActivityStore.events = data.events;
            }
          }
          modalActivityStore.loaded = true;
          return modalActivityStore;
        })
        .catch(() => {
          modalActivityStore.loaded = true;
          return modalActivityStore;
        });
    }
    return modalActivityStore.loadPromise;
  }

  function findStoredRepoActivity(repoName) {
    if (!repoName) return null;
    const lower = repoName.toLowerCase();
    const map = modalActivityStore.repoActivity || {};
    const directKey = Object.keys(map).find(k => k.toLowerCase() === lower);
    if (directKey && map[directKey]) {
      const entry = map[directKey];
      if (Array.isArray(entry.commits) && entry.commits.length) {
        return {
          branch: entry.branch || 'main',
          commits: entry.commits,
          source: 'Sync',
          live: true
        };
      }
    }
    const matchedEvents = (modalActivityStore.events || []).filter(
      ev => ev && ev.repo && ev.repo.toLowerCase() === lower
    );
    if (matchedEvents.length) {
      return {
        branch: matchedEvents[0].branch || 'main',
        commits: matchedEvents.slice(0, 3).map(ev => ({
          sha: '',
          msg: ev.msg,
          iso: ev.iso || ev.time || '',
          url: ev.url || `https://github.com/${GH_OWNER}/${encodeURIComponent(repoName)}`
        })),
        source: 'Sync',
        live: true
      };
    }
    return null;
  }

  async function renderModalActivity(repo) {
    const section = $('#modal-activity');
    const listEl = $('#modal-act-list');
    const statusPill = $('#modal-act-status');
    const statusText = $('#modal-act-status-text');
    const branchEl = $('#modal-act-branch');
    const stepEl = $('#modal-act-step');
    if (!section || !listEl) return;

    const repoName = repo.repoName || (repo.url && repo.url.includes('github.com/')
      ? repo.url.replace(/\/+$/, '').split('/').pop()
      : repo.name);

    if (!repoName) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    const seq = ++modalActivitySeq;

    const paint = ({ commits, branch, source, live }) => {
      if (seq !== modalActivitySeq) return;
      if (branchEl) {
        if (branch) {
          branchEl.textContent = branch;
          branchEl.hidden = false;
        } else {
          branchEl.hidden = true;
        }
      }
      statusPill?.classList.toggle('is-live', Boolean(live));
      if (statusText) statusText.textContent = source || 'Snapshot';

      const TOTAL_SLOTS = 4;
      const timeline = Array.isArray(commits) && commits.length
        ? commits.slice(0, TOTAL_SLOTS).reverse()
        : [];

      if (!timeline.length) {
        if (stepEl) stepEl.textContent = '0/4';
        const fallbackUrl = repo.url || `https://github.com/${GH_OWNER}/${encodeURIComponent(repoName)}`;
        listEl.innerHTML = `
          <div class="act-prog" aria-hidden="true">
            <div class="act-prog-track"><div class="act-prog-fill" style="width:0%;"></div></div>
            <div class="act-prog-dots">${Array.from({ length: TOTAL_SLOTS }, () => '<button type="button" class="act-dot" disabled><span class="act-dot-core"></span></button>').join('')}</div>
          </div>
          <a class="modal-act-item" href="${escModalHtml(fallbackUrl)}" target="_blank" rel="noopener noreferrer">
            <span class="modal-act-marker" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${REPO_ICONS.commit}</svg></span>
            <span class="modal-act-msg">Lihat riwayat commit ${escModalHtml(repoName)}</span>
            <span class="modal-act-time">${escModalHtml(repo.updated || 'Terbaru')}</span>
            <span class="modal-act-arr" aria-hidden="true">&nearr;</span>
          </a>`;
        return;
      }

      const defaultIdx = timeline.length - 1;
      const dotsHtml = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
        const cm = timeline[i];
        if (!cm) {
          return '<button type="button" class="act-dot" disabled aria-hidden="true"><span class="act-dot-core"></span></button>';
        }
        const label = `${cm.sha ? cm.sha + ' · ' : ''}${cm.msg}`;
        return `<button type="button" class="act-dot" data-act-dot="${i}" title="${escModalHtml(label)}" aria-label="Commit ${i + 1}: ${escModalHtml(cm.msg)}"><span class="act-dot-core"></span></button>`;
      }).join('');

      listEl.innerHTML = `
        <div class="act-prog" role="group" aria-label="Bar dot progres aktivitas commit">
          <div class="act-prog-track"><div class="act-prog-fill" id="modal-act-fill"></div></div>
          <div class="act-prog-dots">${dotsHtml}</div>
        </div>
        <a class="modal-act-item" id="modal-act-readout" href="${escModalHtml(repo.url)}" target="_blank" rel="noopener noreferrer">
          <span class="modal-act-marker" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${REPO_ICONS.commit}</svg></span>
          <span class="modal-act-sha" id="modal-act-sha" hidden></span>
          <span class="modal-act-msg" id="modal-act-msg"></span>
          <span class="modal-act-time" id="modal-act-time"></span>
          <span class="modal-act-arr" aria-hidden="true">&nearr;</span>
        </a>`;

      const fillEl = $('#modal-act-fill', listEl);
      const readoutEl = $('#modal-act-readout', listEl);
      const shaEl = $('#modal-act-sha', listEl);
      const msgEl = $('#modal-act-msg', listEl);
      const timeEl = $('#modal-act-time', listEl);
      const dotBtns = $$('.act-dot[data-act-dot]', listEl);

      const selectStep = idx => {
        const safeIdx = Math.max(0, Math.min(timeline.length - 1, idx));
        const cm = timeline[safeIdx];
        const pct = safeIdx === 0 ? (timeline.length === 1 ? 14 : 5) : Math.round((safeIdx / (TOTAL_SLOTS - 1)) * 100);
        if (fillEl) fillEl.style.width = `${pct}%`;
        if (stepEl) stepEl.textContent = `${safeIdx + 1}/${timeline.length}`;
        dotBtns.forEach(b => {
          const bi = Number(b.dataset.actDot);
          b.classList.toggle('is-done', bi <= safeIdx);
          b.classList.toggle('is-current', bi === safeIdx);
          b.setAttribute('aria-pressed', String(bi === safeIdx));
        });
        if (readoutEl) readoutEl.href = cm.url || repo.url;
        if (shaEl) {
          if (cm.sha) { shaEl.textContent = cm.sha; shaEl.hidden = false; }
          else shaEl.hidden = true;
        }
        if (msgEl) msgEl.textContent = cm.msg || `Commit pada ${repoName}`;
        if (timeEl) timeEl.textContent = fmtModalRelTime(cm.iso);
      };

      dotBtns.forEach(b => {
        const bi = Number(b.dataset.actDot);
        b.addEventListener('click', () => {
          selectStep(bi);
          playSynthTone(540 + bi * 70, 'sine', 0.08);
        });
        b.addEventListener('mouseenter', () => selectStep(bi));
        b.addEventListener('focus', () => selectStep(bi));
      });

      selectStep(defaultIdx);
    };

    const cached = repoCommitsCache.get(repoName.toLowerCase());
    if (cached && Date.now() - cached.ts < 3 * 60 * 1000) {
      paint(cached.data);
      return;
    }

    let stored = findStoredRepoActivity(repoName);
    if (!stored && !modalActivityStore.loaded) {
      if (statusText) statusText.textContent = 'Memuat...';
      statusPill?.classList.remove('is-live');
      listEl.innerHTML = '<div class="modal-act-empty">Memuat aktivitas...</div>';
      await ensureModalActivityStore();
      if (seq !== modalActivitySeq) return;
      stored = findStoredRepoActivity(repoName);
    }

    if (stored) {
      paint(stored);
    } else {
      paint({ commits: [], branch: '', source: 'Snapshot', live: false });
    }

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4200);
      const res = await fetch(
        `https://api.github.com/repos/${GH_OWNER}/${encodeURIComponent(repoName)}/commits?per_page=4`,
        { signal: ctrl.signal, headers: { Accept: 'application/vnd.github+json' } }
      ).finally(() => clearTimeout(t));
      if (!res.ok || seq !== modalActivitySeq) return;
      const raw = await res.json();
      if (!Array.isArray(raw) || !raw.length || seq !== modalActivitySeq) return;
      const liveCommits = raw
        .map(cm => ({
          sha: cm.sha ? String(cm.sha).slice(0, 7) : '',
          msg: (cm.commit?.message || '').split('\n')[0] || `Commit pada ${repoName}`,
          iso: cm.commit?.author?.date || cm.commit?.committer?.date || '',
          url: cm.html_url || repo.url
        }))
        .filter(cm => !cm.msg.includes('[skip ci]'))
        .slice(0, 4);
      if (!liveCommits.length) return;
      const liveData = {
        branch: stored?.branch || 'main',
        commits: liveCommits,
        source: 'Live',
        live: true
      };
      repoCommitsCache.set(repoName.toLowerCase(), { ts: Date.now(), data: liveData });
      paint(liveData);
    } catch (_) {}
  }

  function openRepoModal(repo) {
    const modal = $('#project-modal');
    if (!modal || !repo) return;
    const vis = getRepoVisual(repo);
    const starPart = repo.stars > 0 ? ` · ★ ${repo.stars}` : '';
    $('#modal-tag').textContent = `${repo.lang} · ${repo.updated}${starPart}`;
    $('#modal-title').textContent = repo.title || repo.name;
    const emblemEl = $('#modal-emblem');
    if (emblemEl) emblemEl.innerHTML = renderEmblemSvg(vis.shape, vis.icon);
    const coverWrap = $('#modal-cover-wrap');
    const coverArt = $('#modal-cover-art');
    const imgEl = $('#modal-img');
    const catPill = $('#modal-cat-pill');
    if (catPill) catPill.textContent = CAT_LABELS[repo.cat] || repo.lang || 'Proyek';
    if (coverArt) {
      const artRadii = SHAPES[vis.shape] || SHAPES.squircle;
      const artIco = REPO_ICONS[vis.icon] || REPO_ICONS.code;
      coverArt.innerHTML = `<svg class="art-shape" viewBox="0 0 100 100" aria-hidden="true"><path d="${shapePath(artRadii)}" fill="currentColor"/></svg><svg class="art-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${artIco}</svg>`;
    }
    if (imgEl) {
      imgEl.onerror = () => { imgEl.hidden = true; };
      if (repo.img) {
        imgEl.hidden = false;
        imgEl.src = repo.img;
        imgEl.alt = repo.title || repo.name;
        if (coverWrap) coverWrap.hidden = false;
      } else {
        imgEl.hidden = true;
        imgEl.removeAttribute('src');
        if (coverWrap) coverWrap.hidden = false;
      }
    }
    $('#modal-desc').textContent = repo.desc || repo.detail;
    const metricsEl = $('#modal-metrics');
    if (metricsEl) {
      const list = (repo.metrics || []).slice(0, 3);
      metricsEl.style.display = list.length ? '' : 'none';
      metricsEl.innerHTML = list.map((m, i) => {
        const ico = REPO_ICONS[vis.mIcons?.[i] || 'zap'] || REPO_ICONS.zap;
        return `
        <div class="metric-box">
          <span class="metric-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico}</svg></span>
          <div class="metric-copy">
            <strong>${escModalHtml(m.val)}</strong>
            <span>${escModalHtml(m.label)}</span>
          </div>
        </div>`;
      }).join('');
    }
    $('#modal-tech').innerHTML = (repo.tech || [repo.lang]).slice(0, 4).map(t => `<span class="chip">${escModalHtml(t)}</span>`).join('');
    const repoLink = $('#modal-repo');
    if (repoLink) repoLink.href = repo.url;
    const demoLink = $('#modal-demo');
    const demoLabel = $('#modal-demo-label');
    if (demoLink) {
      if (repo.demoUrl) {
        demoLink.href = repo.demoUrl;
        if (demoLabel) demoLabel.textContent = (repo.demoLabel || 'Rilis').replace(/\s*↗$/, '');
        else demoLink.textContent = repo.demoLabel || 'Rilis ↗';
        demoLink.hidden = false;
      } else {
        demoLink.hidden = true;
      }
    }
    modal.dataset.currentUrl = repo.url;
    renderModalActivity(repo);
    modal.showModal();
    setTimeout(() => jelly(modal, 0.032, 0.42), 120);
  }

  function renderGitHubRepos() {
    const grid = $('#repo-grid');
    if (!grid) return;

    const filterBtns = $$('.repo-fbtn[data-cat]');
    const searchInput = $('#repo-search');
    const countEl = $('#repo-count');
    let activeCat = 'all';
    let query = '';

    const draw = () => {
      const q = query.trim().toLowerCase();
      const filtered = GITHUB_REPOS.map((repo, idx) => ({ repo, idx })).filter(({ repo }) => {
        if (activeCat !== 'all' && repo.cat !== activeCat) return false;
        if (!q) return true;
        const hay = `${repo.name} ${repo.title} ${repo.desc} ${repo.lang} ${(repo.tech || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });

      if (countEl) countEl.textContent = `${filtered.length}/${GITHUB_REPOS.length}`;

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="repo-empty">
            <strong>Tidak ada proyek yang cocok</strong>
            <span>Coba ubah kata kunci atau pilih kategori lain.</span>
            <button type="button" class="btn tonal sm" id="repo-reset-filter">Tampilkan Semua Proyek</button>
          </div>
        `;
        $('#repo-reset-filter', grid)?.addEventListener('click', () => {
          activeCat = 'all';
          query = '';
          if (searchInput) searchInput.value = '';
          filterBtns.forEach(b => {
            const on = b.dataset.cat === 'all';
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', String(on));
          });
          draw();
        });
        return;
      }

      grid.innerHTML = filtered.map(({ repo, idx }) => {
        const vis = getRepoVisual(repo);
        const decoRadii = SHAPES[vis.shape] || SHAPES.squircle;
        return `
        <button type="button" class="repo-card" data-repo-idx="${idx}" aria-label="Buka detail proyek ${escModalHtml(repo.title || repo.name)}">
          <svg class="repo-deco" viewBox="0 0 100 100" aria-hidden="true"><path d="${shapePath(decoRadii)}" fill="currentColor"/></svg>
          <div class="repo-top">
            <div class="repo-head">
              <span class="repo-ico" aria-hidden="true">${renderEmblemSvg(vis.shape, vis.icon)}</span>
              <span class="repo-arrow" aria-hidden="true">&nearr;</span>
            </div>
            <div>
              <div class="repo-name">${escModalHtml(repo.title || repo.name)}</div>
              <p class="repo-desc" style="margin-top:4px;">${escModalHtml(repo.desc)}</p>
            </div>
          </div>
          <div class="repo-meta">
            <span class="repo-lang"><i style="background:${repo.color};"></i>${escModalHtml(repo.lang)}</span>
            <div style="display:inline-flex;align-items:center;gap:8px;">
              ${repo.stars > 0 ? `<span class="repo-star">★ ${repo.stars}</span>` : ''}
              <span>${escModalHtml(repo.updated)}</span>
            </div>
          </div>
        </button>`;
      }).join('');

      $$('.repo-card[data-repo-idx]', grid).forEach(card => {
        card.addEventListener('click', () => {
          const repo = GITHUB_REPOS[Number(card.dataset.repoIdx)];
          jelly(card, 0.04, 0.45);
          playSynthTone(620, 'sine', 0.14, 820);
          openRepoModal(repo);
        });
      });
    };

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat || 'all';
        filterBtns.forEach(b => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', String(on));
        });
        jelly(btn, 0.05, 0.45);
        playSynthTone(620, 'sine', 0.1);
        draw();
      });
    });

    searchInput?.addEventListener('input', () => {
      query = searchInput.value;
      draw();
    });

    draw();

    // Auto-open project detail modal when navigated from the top-right 12 Proyek dropdown
    let pendingRepo = null;
    try {
      const qs = new URLSearchParams(window.location.search).get('repo');
      const ss = sessionStorage.getItem('rp-open-repo');
      pendingRepo = qs || ss;
      if (ss) sessionStorage.removeItem('rp-open-repo');
      if (qs && history.replaceState) {
        history.replaceState(null, '', window.location.pathname + window.location.hash);
      }
    } catch (_) {}
    if (pendingRepo) {
      const idx = GITHUB_REPOS.findIndex(r => r.name === pendingRepo);
      if (idx !== -1) {
        const repo = GITHUB_REPOS[idx];
        const card = $(`.repo-card[data-repo-idx="${idx}"]`, grid);
        setTimeout(() => {
          card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          openRepoModal(repo);
        }, prefersReduced() ? 60 : 440);
      }
    }
  }

  function initProjectsDropdown() {
    const barRight = $('.bar-right');
    const oldStat = $('.sys-stat', barRight || document);
    if (!barRight || !oldStat) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'proj-drop-toggle';
    btn.className = 'sys-stat';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'projects-panel');
    btn.title = 'Pilih proyek untuk melihat detail';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 16.8l-5.6 2.9 1.1-6.2L3 9.1l6.2-.9L12 2.5z" /></svg>
      <span>12 Proyek</span>
      <svg class="sys-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>`;
    oldStat.replaceWith(btn);

    let panel = $('#projects-panel', barRight);
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'bar-panel proj-panel';
      panel.id = 'projects-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Daftar 12 proyek publik');
      panel.innerHTML = `
        <div class="panel-head">
          <span class="panel-title">12 Proyek Publik</span>
          <a href="proyek.html" class="proj-all-link" id="proj-drop-all">Semua &rarr;</a>
        </div>
        <div class="proj-drop-list" role="menu">
          ${GITHUB_REPOS.map((r, i) => `
            <button type="button" class="proj-drop-item" role="menuitem" data-drop-repo="${i}">
              <span class="proj-drop-dot" style="background:${r.color};" aria-hidden="true"></span>
              <span class="proj-drop-body">
                <span class="proj-drop-title">${r.title}</span>
                <span class="proj-drop-sub">${r.name} · ${r.lang}</span>
              </span>
              <span class="proj-drop-right">
                ${r.stars > 0 ? `<span class="proj-drop-star">★ ${r.stars}</span>` : ''}
                <span class="proj-drop-arr" aria-hidden="true">&nearr;</span>
              </span>
            </button>`).join('')}
        </div>`;
      barRight.appendChild(panel);
    }

    const setOpen = open => {
      panel.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        const palPanel = $('#palette-panel');
        const palToggle = $('#palette-toggle');
        if (palPanel?.classList.contains('open')) {
          palPanel.classList.remove('open');
          palToggle?.setAttribute('aria-expanded', 'false');
        }
        setTimeout(() => jelly(panel, 0.03, 0.4), 130);
      }
    };

    btn.addEventListener('click', e => {
      e.stopPropagation();
      const willOpen = !panel.classList.contains('open');
      setOpen(willOpen);
      playSynthTone(willOpen ? 640 : 480, 'sine', 0.11);
    });

    const PAGE_FILES = ['index.html', 'profile.html', 'proyek.html', 'palet.html', 'kontak.html'];
    const PAGE_KEYS = ['beranda', 'profile', 'proyek', 'palet', 'kontak'];

    $$('.proj-drop-item[data-drop-repo]', panel).forEach(item => {
      item.addEventListener('click', () => {
        const idx = Number(item.dataset.dropRepo);
        const repo = GITHUB_REPOS[idx];
        if (!repo) return;
        setOpen(false);
        playSynthTone(620, 'sine', 0.14, 820);

        const curPage = document.body.dataset.page || 'beranda';
        if (curPage === 'proyek') {
          const wasMin = document.documentElement.classList.contains('win-minimized');
          if (wasMin) document.dispatchEvent(new Event('rp:restore-win'));
          setTimeout(() => {
            const card = $(`.repo-card[data-repo-idx="${idx}"]`);
            card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            openRepoModal(repo);
          }, wasMin ? 500 : 80);
          return;
        }

        const curIdx = Math.max(0, PAGE_KEYS.indexOf(curPage));
        const targetIdx = PAGE_FILES.indexOf('proyek.html');
        const dir = targetIdx < curIdx ? 'prev' : 'next';
        const targetUrl = `proyek.html?repo=${encodeURIComponent(repo.name)}`;
        try {
          sessionStorage.setItem('rp-open-repo', repo.name);
          sessionStorage.setItem('rp-win-min', '0');
          sessionStorage.setItem('rp-prev-tab', String(curIdx));
          sessionStorage.setItem('rp-nav-dir', dir);
        } catch (_) {}

        if (prefersReduced() || document.documentElement.classList.contains('win-minimized')) {
          window.location.href = targetUrl;
        } else {
          document.documentElement.dataset.navDir = dir;
          document.body.classList.add(dir === 'prev' ? 'leaving-prev' : 'leaving-next');
          setTimeout(() => { window.location.href = targetUrl; }, 400);
        }
      });
    });

    document.addEventListener('click', e => {
      if (panel.classList.contains('open') && !panel.contains(e.target) && !btn.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && panel.classList.contains('open')) {
        e.preventDefault();
        setOpen(false);
      }
    });
  }

  function initProjectModal() {
    const modal = $('#project-modal');
    const closeBtn = $('#modal-close');
    const copyBtn = $('#modal-copy');
    if (!modal) return;

    function openProject(key) {
      const data = PROJECTS[key];
      if (!data) return;
      openRepoModal({
        title: data.title,
        name: data.title,
        updated: data.tag,
        lang: 'Featured',
        stars: 0,
        img: data.img,
        detail: data.desc,
        metrics: data.metrics,
        tech: data.tech,
        url: data.repo
      });
    }

    $$('.open-case').forEach(trigger => {
      trigger.addEventListener('click', () => openProject(trigger.dataset.project));
      trigger.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProject(trigger.dataset.project);
        }
      });
    });

    copyBtn?.addEventListener('click', e => {
      const url = modal.dataset.currentUrl || 'https://github.com/Zi-exa';
      navigator.clipboard?.writeText(url).catch(() => {});
      jelly(e.currentTarget, 0.06, 0.5);
      playSynthTone(760, 'sine', 0.12);
      showToast('URL repositori disalin!');
    });

    let closeTimer = null;
    function closeModalSmooth() {
      if (!modal.open || modal.classList.contains('is-closing')) return;
      modal.style.scale = '';
      if (prefersReduced()) { modal.close(); return; }
      modal.classList.add('is-closing');
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        modal.classList.remove('is-closing');
        if (modal.open) modal.close();
      }, 175);
    }

    closeBtn?.addEventListener('click', closeModalSmooth);
    modal.addEventListener('click', e => {
      if (e.target === modal) closeModalSmooth();
    });
    modal.addEventListener('cancel', e => {
      e.preventDefault();
      closeModalSmooth();
    });
  }

  /* ========================================================================
     10. Lab Sistem: Web Audio Service Telemetry & Infra Soundboard
     ======================================================================== */
  let audioCtx = null;
  let audioMuted = false;
  try { audioMuted = localStorage.getItem('rp-muted') === '1'; } catch (_) {}

  function playSynthTone(freq = 520, type = 'sine', dur = 0.24, freqEnd = null) {
    if (audioMuted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur * 0.85);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) {}
  }

  const PAD_SERVICES = [
    { name: 'HTTP 200',   hz: '4.1 ms',  shape: 'flower',  move: 'twinkle', freq: 880,  end: 1320, type: 'sine',     dur: 0.20, icon: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>' },
    { name: 'Cache Hit',  hz: '0.6 ms',  shape: 'clover',  move: 'jolt',    freq: 660,  end: 990,  type: 'triangle', dur: 0.16, icon: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>' },
    { name: 'DB Commit',  hz: '6.8 ms',  shape: 'scallop', move: 'fill',    freq: 440,  end: 554,  type: 'sine',     dur: 0.28, icon: '<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/>' },
    { name: 'Queue Ack',  hz: '1.9 ms',  shape: 'squircle',move: 'slide',   freq: 523,  end: 784,  type: 'triangle', dur: 0.18, icon: '<path d="M4 12h16M14 6l6 6-6 6"/>' },
    { name: 'Auth OK',    hz: '2.4 ms',  shape: 'shield',  move: 'ring',    freq: 587,  end: 880,  type: 'sine',     dur: 0.24, icon: '<path d="M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7l7-4z"/>' },
    { name: 'Trace Span', hz: 'OTel v1', shape: 'star',    move: 'glow',    freq: 740,  end: 1108, type: 'sine',     dur: 0.26, icon: '<path d="M3 12h4l3-6 4 12 3-6h4"/>' }
  ];

  const PAD_INFRA = [
    { name: 'CI Pass',    hz: '248 ok',  shape: 'burst',   move: 'snap',    freq: 620,  end: 930,  type: 'sine',     dur: 0.20, icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
    { name: 'Canary Up',  hz: '10% split',shape: 'cloud',  move: 'rise',    freq: 494,  end: 740,  type: 'sine',     dur: 0.26, icon: '<path d="M12 19V5M6 11l6-6 6 6"/>' },
    { name: 'Auto Scale', hz: '+4 pods', shape: 'pill',    move: 'jelly',   freq: 392,  end: 587,  type: 'triangle', dur: 0.28, icon: '<rect x="3" y="10" width="5" height="5" rx="1"/><rect x="10" y="10" width="5" height="5" rx="1"/><rect x="17" y="10" width="4" height="5" rx="1"/>' },
    { name: 'Failover',   hz: 'Active',  shape: 'gem',     move: 'spin',    freq: 330,  end: 440,  type: 'triangle', dur: 0.30, icon: '<path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/>' },
    { name: 'Rate Limit', hz: '429 guard',shape: 'cookie', move: 'tap',     freq: 294,  end: 220,  type: 'triangle', dur: 0.16, icon: '<circle cx="12" cy="12" r="8"/><path d="M7 7l10 10"/>' },
    { name: 'Deploy Live',hz: 'v2.4.0',  shape: 'arch',    move: 'beat',    freq: 523,  end: 1046, type: 'sine',     dur: 0.34, icon: '<path d="M12 2l3 7h7l-5.5 4.2L18.5 21 12 16.5 5.5 21l2-7.8L2 9h7z"/>' }
  ];

  function morphPadShape(pathEl, radii) {
    if (!pathEl || prefersReduced()) return;
    const start = performance.now();
    const dur = 640;
    function frame(now) {
      const p = Math.min(1, (now - start) / dur);
      const t = Math.sin(p * Math.PI);
      pathEl.setAttribute('d', shapePath(radii, t));
      if (p < 1) requestAnimationFrame(frame);
      else pathEl.setAttribute('d', shapePath(radii, 0));
    }
    requestAnimationFrame(frame);
  }

  function spawnShockwave(stage, radii) {
    if (prefersReduced()) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'pad-ring');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', shapePath(radii, 0.45));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '3.5');
    svg.appendChild(path);
    stage.appendChild(svg);
    setTimeout(() => svg.remove(), 920);
  }

  function initSoundboard() {
    const g1 = $('#pad-group-ui');
    const g2 = $('#pad-group-motion');
    const readout = $('#lab-readout');
    const muteBtn = $('#mute-audio');
    const seqBtn = $('#play-sequence');
    if (!g1 || !g2) return;

    const allTriggers = [];

    function renderGroup(container, list, isAlt) {
      list.forEach(item => {
        const radii = SHAPES[item.shape] || SHAPES.flower;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pad' + (isAlt ? ' alt' : '');
        btn.innerHTML = `
          <span class="pad-stage">
            <svg class="pad-svg" viewBox="0 0 100 100" aria-hidden="true">
              <path d="${shapePath(radii)}" fill="currentColor"></path>
            </svg>
            <svg class="gm" data-move="${item.move}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              ${item.icon}
            </svg>
          </span>
          <span class="pad-name">${item.name}</span>
          <span class="pad-hz">${item.hz}</span>
        `;

        const stage = btn.querySelector('.pad-stage');
        const pathEl = btn.querySelector('.pad-svg path');

        function fire() {
          playSynthTone(item.freq, item.type, item.dur, item.end);
          morphPadShape(pathEl, radii);
          spawnShockwave(stage, radii);
          jelly(btn, 0.13, 0.65);

          btn.classList.remove('playing');
          void btn.offsetWidth;
          btn.classList.add('playing');
          setTimeout(() => btn.classList.remove('playing'), 620);

          if (readout) {
            readout.textContent = `EVENT ${item.name} · ${item.hz} · status=OK`;
          }
        }

        btn.addEventListener('click', fire);
        allTriggers.push(fire);
        container.appendChild(btn);
      });
    }

    renderGroup(g1, PAD_SERVICES, false);
    renderGroup(g2, PAD_INFRA, true);

    muteBtn?.addEventListener('click', () => {
      audioMuted = !audioMuted;
      muteBtn.setAttribute('aria-pressed', String(audioMuted));
      muteBtn.textContent = audioMuted ? 'Suara: Bisu' : 'Suara: Aktif';
      jelly(muteBtn, 0.06, 0.5);
    });

    seqBtn?.addEventListener('click', () => {
      jelly(seqBtn, 0.06, 0.5);
      [0, 1, 2, 6, 7, 11].forEach((idx, step) => {
        setTimeout(() => allTriggers[idx]?.(), step * 190);
      });
    });
  }

  /* ========================================================================
     11. Palettes & Circular View Transitions
     ======================================================================== */
  const PALETTES = [
    { id: 'lucid',       name: 'Lucid',       bg: '#0e1415', s: '#1a2121', a: '#80d4dc', b: '#00f0ff', c: '#b7c7ea' },
    { id: 'catppuccin',  name: 'Catppuccin',  bg: '#11111b', s: '#1e1e2e', a: '#89dceb', b: '#a6e3a1', c: '#fab387' },
    { id: 'gruvbox',     name: 'Gruvbox',     bg: '#1d2021', s: '#32302f', a: '#fe8019', b: '#fabd2f', c: '#b8bb26' },
    { id: 'nightfox',    name: 'Nightfox',    bg: '#131a24', s: '#212e3f', a: '#719cd6', b: '#63cdcf', c: '#f4a261' },
    { id: 'nord',        name: 'Nord',        bg: '#242933', s: '#343b48', a: '#88c0d0', b: '#81a1c1', c: '#a3be8c' },
    { id: 'tokyo-night', name: 'Tokyo Night', bg: '#131621', s: '#20263a', a: '#7aa2f7', b: '#73daca', c: '#e0af68' }
  ];

  const COLOR_ROLES = [
    { label: 'Primary',           token: '--accent' },
    { label: 'On primary',        token: '--on-accent' },
    { label: 'Primary container', token: '--accent-c' },
    { label: 'Secondary',         token: '--secondary' },
    { label: 'Tertiary',          token: '--tertiary' },
    { label: 'Error',             token: '--error' },
    { label: 'Surface',           token: '--s1' },
    { label: 'Surface high',      token: '--s3' },
    { label: 'On surface',        token: '--text' },
    { label: 'Outline',           token: '--line' }
  ];

  function rgbToHex(val) {
    if (!val) return '';
    val = val.trim();
    if (val.startsWith('#')) return val.toLowerCase();
    const m = val.match(/\d+/g);
    if (!m || m.length < 3) return val;
    return '#' + m.slice(0, 3).map(n => Number(n).toString(16).padStart(2, '0')).join('');
  }

  function applyWithTransition(event, mutator) {
    const x = event?.clientX ?? window.innerWidth / 2;
    const y = event?.clientY ?? 24;
    const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.documentElement.style.setProperty('--vt-x', `${x}px`);
    document.documentElement.style.setProperty('--vt-y', `${y}px`);
    document.documentElement.style.setProperty('--vt-r', `${Math.ceil(maxR)}px`);

    if (document.startViewTransition && !prefersReduced()) {
      document.documentElement.classList.add('vt-theme');
      const vt = document.startViewTransition(mutator);
      vt.finished.finally(() => document.documentElement.classList.remove('vt-theme'));
    } else {
      mutator();
      if (!prefersReduced()) {
        const rip = document.createElement('div');
        rip.className = 'vt-ripple';
        document.body.appendChild(rip);
        setTimeout(() => rip.remove(), 580);
      }
    }
  }

  function initThemeAndPalettes() {
    const tilesWrap = $('#pal-tiles');
    const rolesWrap = $('#roles-list');
    const panelPals = $('#panel-palettes');
    const panelName = $('#panel-active-name');
    const segDark = $('#seg-dark');
    const segLight = $('#seg-light');
    const pageDark = $('#pal-page-dark');
    const pageLight = $('#pal-page-light');
    const pageStatus = $('#pal-page-status');
    const copyCssBtn = $('#pal-copy-css');
    const themeToggle = $('#theme-toggle');
    const palToggle = $('#palette-toggle');
    const palPanel = $('#palette-panel');

    const PAL_WALL_NAMES = {
      lucid: 'Waves',
      catppuccin: 'Sakura',
      gruvbox: 'Canyon',
      nightfox: 'Pines',
      nord: 'Alpine',
      tokyonight: 'Shibuya'
    };

    const ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>';
    const ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>';

    function syncUI() {
      const theme = document.documentElement.getAttribute('data-theme') || 'dark';
      const pal = document.documentElement.getAttribute('data-palette') || 'lucid';
      const palObj = PALETTES.find(p => p.id === pal) || PALETTES[0];
      const statusStr = `${palObj.name} · ${theme === 'dark' ? 'Gelap' : 'Terang'}`;

      segDark?.classList.toggle('active', theme === 'dark');
      segLight?.classList.toggle('active', theme === 'light');
      pageDark?.classList.toggle('active', theme === 'dark');
      pageLight?.classList.toggle('active', theme === 'light');
      if (panelName) panelName.textContent = statusStr;
      if (pageStatus) pageStatus.textContent = `${statusStr} · Wall ${PAL_WALL_NAMES[pal] || 'Sync'}`;
      if (themeToggle) {
        const isLight = theme === 'light';
        themeToggle.innerHTML = isLight ? ICON_MOON : ICON_SUN;
        themeToggle.setAttribute('aria-label', isLight ? 'Ganti ke mode gelap' : 'Ganti ke mode terang');
        themeToggle.setAttribute('title', isLight ? 'Ganti ke mode gelap' : 'Ganti ke mode terang');
        themeToggle.setAttribute('aria-pressed', String(isLight));
      }

      $$('.pal-tile').forEach(t => t.classList.toggle('active', t.dataset.pal === pal));
      $$('.mini-pal').forEach(t => t.classList.toggle('active', t.dataset.pal === pal));

      if (rolesWrap) {
        const cs = getComputedStyle(document.documentElement);
        rolesWrap.innerHTML = COLOR_ROLES.map(r => {
          const hex = rgbToHex(cs.getPropertyValue(r.token));
          return `
            <button type="button" class="role-row" data-hex="${hex}" title="Klik untuk menyalin ${hex}">
              <span class="role-left">
                <span class="role-dot" style="background:var(${r.token});"></span>
                <span class="role-name">${r.label}</span>
              </span>
              <span class="role-hex">${hex}</span>
            </button>
          `;
        }).join('');

        $$('.role-row', rolesWrap).forEach(row => {
          row.addEventListener('click', () => {
            const hex = row.dataset.hex;
            navigator.clipboard?.writeText(hex).catch(() => {});
            jelly(row, 0.05, 0.45);
            playSynthTone(760, 'sine', 0.1);
            showToast(`Disalin: ${hex}`);
          });
        });
      }
    }

    function setPalette(id, event) {
      applyWithTransition(event, () => {
        document.documentElement.setAttribute('data-palette', id);
        try { localStorage.setItem('rp-palette', id); } catch (_) {}
        syncUI();
        document.dispatchEvent(new CustomEvent('rp:palette', { detail: id }));
      });
      playSynthTone(620, 'sine', 0.16, 840);
    }
    document.addEventListener('rp:set-palette', e => {
      const id = e.detail?.id;
      if (id && PALETTES.some(p => p.id === id)) setPalette(id, e.detail.event);
    });

    function setTheme(mode, event) {
      applyWithTransition(event, () => {
        document.documentElement.setAttribute('data-theme', mode);
        try { localStorage.setItem('rp-theme', mode); } catch (_) {}
        syncUI();
        document.dispatchEvent(new CustomEvent('rp:theme', { detail: mode }));
      });
      playSynthTone(mode === 'light' ? 740 : 420, 'triangle', 0.14);
    }

    if (tilesWrap) {
      tilesWrap.innerHTML = PALETTES.map(p => `
        <button type="button" class="pal-tile" data-pal="${p.id}">
          <div class="pal-preview" style="background:${p.bg};">
            <div class="pal-swatches">
              <span style="background:${p.a};"></span>
              <span style="background:${p.b};"></span>
              <span style="background:${p.c};"></span>
            </div>
            <div class="pal-bars">
              <span style="background:${p.s};width:52%;"></span>
              <span style="background:${p.a};width:30%;"></span>
            </div>
          </div>
          <div class="pal-meta">
            <div>
              <strong>${p.name}</strong>
              <span class="pal-wall-tag">Wall · ${PAL_WALL_NAMES[p.id] || 'Sync'}</span>
            </div>
            <span class="pal-check" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </span>
          </div>
        </button>
      `).join('');

      $$('.pal-tile', tilesWrap).forEach(btn => {
        btn.addEventListener('click', e => {
          setPalette(btn.dataset.pal, e);
          jelly(btn, 0.06, 0.5);
        });
      });
    }

    if (panelPals) {
      panelPals.innerHTML = PALETTES.map(p => `
        <button type="button" class="mini-pal" data-pal="${p.id}">
          <span>${p.name}</span>
          <span class="mini-dots">
            <i style="background:${p.a};"></i>
            <i style="background:${p.b};"></i>
          </span>
        </button>
      `).join('');

      $$('.mini-pal', panelPals).forEach(btn => {
        btn.addEventListener('click', e => {
          setPalette(btn.dataset.pal, e);
          jelly(btn, 0.06, 0.5);
        });
      });
    }

    segDark?.addEventListener('click', e => setTheme('dark', e));
    segLight?.addEventListener('click', e => setTheme('light', e));
    pageDark?.addEventListener('click', e => setTheme('dark', e));
    pageLight?.addEventListener('click', e => setTheme('light', e));

    copyCssBtn?.addEventListener('click', () => {
      const cs = getComputedStyle(document.documentElement);
      const pal = document.documentElement.getAttribute('data-palette') || 'lucid';
      const theme = document.documentElement.getAttribute('data-theme') || 'dark';
      const lines = COLOR_ROLES.map(r => `  ${r.token}: ${rgbToHex(cs.getPropertyValue(r.token))};`);
      const cssBlock = `/* ${pal} (${theme}) — ZxiruL Portfolio */\n:root {\n${lines.join('\n')}\n}`;
      navigator.clipboard?.writeText(cssBlock).catch(() => {});
      jelly(copyCssBtn, 0.06, 0.45);
      playSynthTone(780, 'sine', 0.12);
      showToast(`CSS :root (${pal} · ${theme}) disalin!`);
    });

    themeToggle?.addEventListener('click', e => {
      const cur = document.documentElement.getAttribute('data-theme') || 'dark';
      setTheme(cur === 'dark' ? 'light' : 'dark', e);
      jelly(themeToggle, 0.1, 0.5);
    });

    palToggle?.addEventListener('click', e => {
      e.stopPropagation();
      const open = palPanel.classList.toggle('open');
      palToggle.setAttribute('aria-expanded', String(open));
      if (open) {
        const projPanel = $('#projects-panel');
        const projToggle = $('#proj-drop-toggle');
        if (projPanel?.classList.contains('open')) {
          projPanel.classList.remove('open');
          projToggle?.setAttribute('aria-expanded', 'false');
        }
        setTimeout(() => jelly(palPanel, 0.035, 0.4), 140);
      }
    });

    document.addEventListener('click', e => {
      if (palPanel?.classList.contains('open') && !palPanel.contains(e.target) && e.target !== palToggle) {
        palPanel.classList.remove('open');
        palToggle?.setAttribute('aria-expanded', 'false');
      }
    });

    syncUI();
  }

  /* ========================================================================
     12. Kontak & Interactive Engineering Terminal
     ======================================================================== */
  function initContactAndTerminal() {
    let activeTopic = 'Aplikasi / Sistem';
    const topicBtns = [$('#topic-project'), $('#topic-collab')].filter(Boolean);
    topicBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        activeTopic = btn.dataset.topic;
        topicBtns.forEach(b => b.classList.toggle('active', b === btn));
        jelly(btn, 0.05, 0.45);
      });
    });

    const buildDraft = () => {
      const name = ($('#c-name')?.value || '').trim();
      const msg = ($('#c-msg')?.value || '').trim();
      return {
        name,
        msg,
        title: `[${activeTopic}] dari ${name || 'Pengunjung Portofolio'}`,
        body: `Halo ZxiruL (@Zi-exa),\n\n**Topik:** ${activeTopic}\n**Pengirim:** ${name || '-'}\n\n${msg}\n\n---\nDikirim dari https://zi-exa.github.io/kontak.html`
      };
    };

    $('#contact-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const draft = buildDraft();
      navigator.clipboard?.writeText(`${draft.title}\n\n${draft.body}`).catch(() => {});
      const issueUrl = `https://github.com/Zi-exa/Zi-exa.github.io/issues/new?title=${encodeURIComponent(draft.title)}&body=${encodeURIComponent(draft.body)}`;
      window.open(issueUrl, '_blank', 'noopener,noreferrer');
      jelly($('#submit-contact'), 0.07, 0.55);
      playSynthTone(660, 'sine', 0.18, 990);
      showToast('Membuka GitHub untuk mengirim pesan + draft disalin!');
      e.target.reset();
    });

    $('#copy-draft-btn')?.addEventListener('click', e => {
      const form = $('#contact-form');
      if (form && !form.reportValidity()) return;
      const draft = buildDraft();
      navigator.clipboard?.writeText(`${draft.title}\n\n${draft.body}`).catch(() => {});
      jelly(e.currentTarget, 0.06, 0.5);
      playSynthTone(760, 'sine', 0.12);
      showToast('Draft pesan disalin ke clipboard!');
    });

    $('#copy-handle-btn')?.addEventListener('click', e => {
      navigator.clipboard?.writeText('https://zi-exa.github.io/').catch(() => {});
      jelly(e.currentTarget, 0.06, 0.5);
      playSynthTone(780, 'sine', 0.12);
      showToast('Link https://zi-exa.github.io/ disalin!');
    });

    const out = $('#term-output');
    const initialHTML = out?.innerHTML || '';
    const CMD_RESPONSES = {
      channels: {
        cmd: 'contact --channels',
        res: `GitHub   : https://github.com/Zi-exa
Pesan    : https://github.com/Zi-exa/Zi-exa.github.io/issues/new
Live Web : https://zi-exa.github.io/
Zona     : Indonesia (WIB · UTC+7)`
      },
      stack: {
        cmd: 'cat stack.json',
        res: `{
  "languages": ["TypeScript", "JavaScript", "PHP 8.4", "Python", "Kotlin", "CSS/GLSL"],
  "frameworks": ["Expo React Native", "Laravel 13", "Node.js", "Baileys", "Selenium"],
  "backend_ops": ["Supabase", "PostgreSQL", "FCM Push", "Docker", "Vite", "GitHub Releases"]
}`
      },
      exp: {
        cmd: 'git log --repos --oneline',
        res: `Des 2026  Zi-exa.github.io, wa-muse-bridge (Lekto Bot) & track-resi (Laravel 13)
Okt 2026  sunan-notifier-workspace + mobile + releases (Expo + Supabase ★2)
Sep 2026  LabelPrinter420B (Kotlin thermal label printer)
Mei 2026  perumahan-karya-barokah-sejahtera & shopeehunter-docs
Mar 2026  dotfiles (Komorebi/YASB), kompres-file, vscode & zen-browser`
      }
    };

    $$('.term-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.cmd;
        jelly(btn, 0.08, 0.5);
        playSynthTone(520, 'triangle', 0.1);
        if (!out) return;
        if (key === 'clear') {
          out.innerHTML = initialHTML;
          return;
        }
        const entry = CMD_RESPONSES[key];
        if (!entry) return;
        const block = document.createElement('div');
        block.innerHTML = `
          <div class="cmd-line" style="margin-top:6px;">
            <span class="prompt-path">~/kontak</span>
            <span class="prompt-sym">❯</span>
            <span class="cmd-text">${entry.cmd}</span>
          </div>
          <div class="cmd-out">${entry.res}</div>
        `;
        out.appendChild(block);
        out.scrollTop = out.scrollHeight;
      });
    });

    $('#term-copy')?.addEventListener('click', e => {
      navigator.clipboard?.writeText('https://github.com/Zi-exa').catch(() => {});
      jelly(e.currentTarget, 0.06, 0.5);
      showToast('Link https://github.com/Zi-exa disalin!');
    });
  }

  /* ========================================================================
     13. Project Category Filter & Real-Time System Load / Latency Simulator
     ======================================================================== */
  function initProjectFilters() {
    const btns = $$('.filter-btn');
    const cards = $$('.feature[data-cat]');
    if (!btns.length || !cards.length) return;

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filter;
        btns.forEach(b => b.classList.toggle('active', b === btn));
        jelly(btn, 0.06, 0.5);
        playSynthTone(620, 'sine', 0.12);
        cards.forEach(card => {
          const show = cat === 'all' || card.dataset.cat === cat;
          card.classList.toggle('hidden-card', !show);
          if (show) jelly(card, 0.025, 0.4);
        });
      });
    });
  }

  function initSystemSimulator() {
    const canvas = $('#lab-spring-canvas');
    const rpsSlider = $('#sl-rps');
    const nodesSlider = $('#sl-nodes');
    const rpsVal = $('#val-rps');
    const nodesVal = $('#val-nodes');
    const spikeBtn = $('#btn-test-spring');
    const puck = $('#spring-puck');
    const latBadge = $('#sim-latency-badge');
    if (!canvas || !rpsSlider || !nodesSlider) return;

    const ctx = canvas.getContext('2d');
    let phase = 0;
    let spikeBoost = 0;

    function computeMetrics() {
      const rps = Number(rpsSlider.value);
      const nodes = Number(nodesSlider.value);
      const loadPerNode = rps / (nodes * 420);
      const baseP99 = 6 + Math.pow(Math.max(0.2, loadPerNode), 1.95) * 18 + spikeBoost * 26;
      return { rps, nodes, loadPerNode, p99: Math.min(240, baseP99) };
    }

    function draw() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cs = getComputedStyle(document.documentElement);
        const bg = cs.getPropertyValue('--bg').trim();
        const line = cs.getPropertyValue('--line').trim();
        const accent = cs.getPropertyValue('--accent').trim();
        const tert = cs.getPropertyValue('--tertiary').trim();
        const err = cs.getPropertyValue('--error').trim();
        const mark = cs.getPropertyValue('--mark').trim();
        const w = rect.width, h = rect.height;

        const { p99 } = computeMetrics();
        if (latBadge) latBadge.textContent = `p99: ${p99.toFixed(1)} ms`;
        if (puck) puck.textContent = p99 < 45 ? 'OK' : p99 < 95 ? 'WARN' : 'HIGH';

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // SLA threshold line (50ms)
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(16, h * 0.44);
        ctx.lineTo(w - 16, h * 0.44);
        ctx.stroke();
        ctx.setLineDash([]);

        // Throughput baseline wave (tertiary)
        ctx.strokeStyle = tert;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 16; x <= w - 16; x += 4) {
          const t = (x - 16) / (w - 32);
          const y = h * 0.72 + Math.sin(t * 14 - phase * 1.1) * 9 + Math.cos(t * 7 + phase) * 5;
          x === 16 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Live p99 Latency curve
        ctx.strokeStyle = p99 > 95 ? err : accent;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        const normY = Math.min(0.82, p99 / 150);
        for (let x = 16; x <= w - 16; x += 2) {
          const t = (x - 16) / (w - 32);
          const wave = Math.sin(t * 18 - phase * 1.4) * (6 + normY * 14) + Math.cos(t * 9 - phase * 0.7) * 5;
          const y = h * 0.88 - normY * (h * 0.68) + wave;
          x === 16 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Live telemetry probe dot
        const px = w - 20;
        const py = h * 0.88 - normY * (h * 0.68) + Math.sin(18 - phase * 1.4) * (6 + normY * 14);
        ctx.fillStyle = p99 > 95 ? err : mark;
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!prefersReduced()) {
        phase += 0.04;
        spikeBoost *= 0.94;
      }
      requestAnimationFrame(draw);
    }

    const syncLabels = () => {
      if (rpsVal) rpsVal.textContent = `${rpsSlider.value} req/s`;
      if (nodesVal) nodesVal.textContent = `${nodesSlider.value} pods`;
    };
    rpsSlider.addEventListener('input', syncLabels);
    nodesSlider.addEventListener('input', syncLabels);
    syncLabels();

    spikeBtn?.addEventListener('click', () => {
      spikeBoost = 1.4;
      jelly(puck, 0.18, 0.65);
      playSynthTone(460, 'triangle', 0.22, 820);
      const { rps, nodes, p99 } = computeMetrics();
      showToast(`Spike Test: ${rps} RPS / ${nodes} pods · p99 ${p99.toFixed(1)}ms`);
    });

    requestAnimationFrame(draw);
  }

  /* ========================================================================
     14. Global Tactile Polish
     ======================================================================== */
  function initTactilePolish() {
    $$('.btn, .dock-item').forEach(el => {
      el.addEventListener('pointerdown', () => jelly(el, 0.075, 0.55));
    });
    $$('.dock-item').forEach(el => {
      el.addEventListener('mouseenter', () => jelly(el, 0.065, 0.5));
    });

    const menuBtn = $('#mobile-menu-btn');
    const mobileNav = $('#mobile-nav');
    menuBtn?.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) jelly(mobileNav, 0.035, 0.4);
    });
    $$('#mobile-nav a').forEach(a => {
      a.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        menuBtn?.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ========================================================================
     15. Desktop Window Controls (Maximize, Scroll-Top, Keyboard Slide)
     ======================================================================== */
  function initWindowControls() {
    const winBar = $('#win-bar');
    const winBody = $('#win-body');
    const maxBtns = $$('[data-win-max]');
    const topBtns = $$('[data-win-top]');
    if (!winBar) return;

    const pageTitles = { beranda: 'Beranda', profile: 'Profile', proyek: 'Proyek', palet: 'Palet', kontak: 'Kontak' };
    const pageKey = document.body.dataset.page || 'beranda';
    const pageTitle = pageTitles[pageKey] || 'Window';

    const WALLS = [
      { id: 'lucid',       name: 'Lucid',       dark: 'assets/wallpapers/lucid-dark.webp',       light: 'assets/wallpapers/lucid-light.webp' },
      { id: 'catppuccin',  name: 'Catppuccin',  dark: 'assets/wallpapers/catppuccin-dark.webp',  light: 'assets/wallpapers/catppuccin-light.webp' },
      { id: 'gruvbox',     name: 'Gruvbox',     dark: 'assets/wallpapers/gruvbox-dark.webp',     light: 'assets/wallpapers/gruvbox-light.webp' },
      { id: 'nightfox',    name: 'Nightfox',    dark: 'assets/wallpapers/nightfox-dark.webp',    light: 'assets/wallpapers/nightfox-light.webp' },
      { id: 'nord',        name: 'Nord',        dark: 'assets/wallpapers/nord-dark.webp',        light: 'assets/wallpapers/nord-light.webp' },
      { id: 'tokyo-night', name: 'Tokyo Night', dark: 'assets/wallpapers/tokyo-night-dark.webp', light: 'assets/wallpapers/tokyo-night-light.webp' }
    ];
    const getThemeMode = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const wallSrcFor = (w, mode = getThemeMode()) => (mode === 'light' ? w.light : w.dark);

    // Inject GPU-isolated full-bleed wallpaper backdrop behind everything
    let bgWall = $('#bg-wall');
    if (!bgWall) {
      bgWall = document.createElement('div');
      bgWall.className = 'bg-wall';
      bgWall.id = 'bg-wall';
      bgWall.setAttribute('aria-hidden', 'true');
      bgWall.innerHTML = '<img class="bg-wall-img" id="bg-wall-img" alt="" decoding="async" /><div class="bg-wall-scrim"></div>';
      document.body.insertBefore(bgWall, document.body.firstChild);
    }
    const bgWallImg = $('#bg-wall-img');

    const thumbMarkup = () => {
      const mode = getThemeMode();
      return WALLS.map(w => {
        const src = wallSrcFor(w, mode);
        return `<button type="button" class="dw-thumb" data-wall-pick="${w.id}" title="${w.name}" aria-label="Wallpaper ${w.name}"><img src="${src}" alt="${w.name}" loading="lazy" /></button>`;
      }).join('');
    };

    // Inject minimalist interactive desktop wallpaper behind <main>
    let wall = $('#desktop-wall');
    if (!wall) {
      wall = document.createElement('section');
      wall.className = 'desktop-wall';
      wall.id = 'desktop-wall';
      wall.setAttribute('aria-label', 'Desktop minimalis');
      wall.innerHTML = `
        <div class="dw-stage">
          <div class="dw-center">
            <div class="dw-widgets">
              <article class="dw-card dw-w-greet" data-dw-drag="greet" aria-label="Widget sapaan (bisa digeser)">
                <div class="dw-greet-top">
                  <button type="button" class="dw-greet-ico" id="dw-greet-ico" data-period="malam" title="Putar ulang animasi sapaan" aria-label="Putar ulang animasi sapaan">
                    <span class="dw-ico-capsule" id="dw-greet-capsule" aria-hidden="true">
                      <span class="dw-ico-pill-text" id="dw-greet-pill-text">12 Proyek</span>
                    </span>
                    <span class="dw-ico-svg" id="dw-greet-svg" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.4 6.4 0 0 0 10.5 10.5Z"/><path class="dw-star" d="M18.5 5.5v3M17 7h3"/></svg>
                    </span>
                  </button>
                  <span class="dw-grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
                </div>
                <div class="dw-greet-main">
                  <div class="dw-greet-title"><span class="dw-gt-line">Selamat</span><span class="acc dw-gt-wave" aria-label="datang"><span class="dw-ch" style="--ci:0">d</span><span class="dw-ch" style="--ci:1">a</span><span class="dw-ch" style="--ci:2">t</span><span class="dw-ch" style="--ci:3">a</span><span class="dw-ch" style="--ci:4">n</span><span class="dw-ch" style="--ci:5">g</span></span></div>
                  <div class="dw-greet-note">di portofolio <strong>ZxiruL.</strong></div>
                </div>
                <div class="dw-greet-foot">
                  <span id="dw-greet-date">Jumat, 25 Des</span>
                  <span class="dw-greet-zone"><i class="dw-greet-dot" aria-hidden="true"></i><span id="dw-greet-period">Malam</span></span>
                </div>
              </article>
              <article class="dw-card dw-w-clock" data-dw-drag="clock" aria-label="Widget jam lokal (bisa digeser)">
                <span class="dw-grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
                <div class="clock-face" aria-live="off">
                  <div class="clock-hh" id="dw-clock-hh">02</div>
                  <div class="clock-side">
                    <div class="clock-mm" id="dw-clock-mm">40</div>
                    <div class="clock-ampm" id="dw-clock-ampm" aria-label="AM">AM</div>
                  </div>
                </div>
              </article>
              <article class="dw-card dw-w-term" data-dw-drag="profile" aria-label="Widget profil terminal (bisa digeser)">
                <div class="dw-term-bar">
                  <span class="dw-term-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                  <span class="dw-term-title">~/zi-exa</span>
                  <span class="dw-grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
                </div>
                <div class="dw-term-body">
                  <div class="dw-term-head">
                    <span class="dw-term-badge" aria-hidden="true">
                      <svg viewBox="0 0 32 32" fill="none"><path d="M5.5 10.5H14.8L5.5 21.5H14.8M18.2 10.5L26.5 21.5M26.5 10.5L18.2 21.5" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </span>
                    <div class="dw-term-id">
                      <div class="dw-term-user"><span class="u">zxirul</span><span class="at">@</span><span class="h">zi-exa</span></div>
                      <span class="dw-term-role">Software Engineer</span>
                    </div>
                  </div>
                  <div class="dw-term-info">
                    <div class="dw-term-row"><span class="dw-term-k">Stack</span><span class="dw-term-v">TS · RN · Laravel · Py</span></div>
                    <div class="dw-term-row"><span class="dw-term-k">Repos</span><span class="dw-term-v">12 public · 4 ★</span></div>
                    <div class="dw-term-row"><span class="dw-term-k">Loc</span><span class="dw-term-v">Indonesia (WIB)</span></div>
                    <div class="dw-term-row"><span class="dw-term-k">Stat</span><span class="dw-term-v"><span class="ok">● Open to Collab</span></span></div>
                  </div>
                  <div class="dw-term-foot">
                    <div class="dw-term-swatches" aria-hidden="true">
                      <i style="background:var(--error);"></i><i style="background:var(--success);"></i><i style="background:var(--tertiary);"></i>
                      <i style="background:var(--accent);"></i><i style="background:var(--mark);"></i><i style="background:var(--secondary);"></i>
                    </div>
                    <button type="button" class="dw-open-cmd" id="dw-restore" aria-label="Buka window aktif">
                      <span>❯</span>
                      <span id="dw-active-label">${pageTitle}</span>
                    </button>
                  </div>
                </div>
              </article>
              <article class="dw-card dw-w-wall" data-dw-drag="wall" aria-label="Widget wallpaper desktop (bisa digeser)">
                <div class="dw-wall-cover">
                  <img id="dw-wall-preview" alt="Preview wallpaper aktif" draggable="false" />
                  <span class="dw-wall-badge" id="dw-wall-mode">Gelap</span>
                  <span class="dw-cover-grip" aria-hidden="true"><span class="dw-grip"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>
                </div>
                <div class="dw-wall-mid">
                  <div class="dw-wall-info">
                    <span class="dw-wall-kicker">Wallpaper</span>
                    <strong class="dw-wall-title" id="dw-wall-title">Lucid</strong>
                  </div>
                  <div class="dw-wall-nav">
                    <button type="button" class="dw-wall-step" id="dw-wall-prev" title="Wallpaper sebelumnya" aria-label="Wallpaper sebelumnya">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="dw-wall-step" id="dw-wall-next" title="Wallpaper berikutnya" aria-label="Wallpaper berikutnya">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                  </div>
                </div>
                <div class="dw-wall-dots" id="dw-wall-dots" role="group" aria-label="Pilih wallpaper desktop"></div>
              </article>
            </div>
          </div>
        </div>`;
      const mainEl = $('main');
      if (mainEl && mainEl.parentNode) mainEl.parentNode.insertBefore(wall, mainEl);
      window.dispatchEvent(new Event('rp:dw-ready'));
    }

    const WALL_DOT_COLORS = {
      lucid: '#80D4DC',
      catppuccin: '#CBA6F7',
      gruvbox: '#FE8019',
      nightfox: '#719CD6',
      nord: '#88C0D0',
      'tokyo-night': '#7AA2F7'
    };
    const dwDotsWrap = $('#dw-wall-dots', wall);
    if (dwDotsWrap) {
      dwDotsWrap.innerHTML = WALLS.map(w => {
        const c = WALL_DOT_COLORS[w.id] || '#80D4DC';
        return `<button type="button" class="dw-wall-dot" data-wall-pick="${w.id}" style="--dot-c:${c}" title="${w.name}" aria-label="Wallpaper ${w.name}"></button>`;
      }).join('');
    }

    // Add Wallpaper switcher inside top-right palette popover too
    const palPanel = $('#palette-panel');
    if (palPanel && !palPanel.querySelector('.panel-walls')) {
      const wHead = document.createElement('div');
      wHead.className = 'panel-wall-head';
      wHead.innerHTML = '<span>Wallpaper Desktop</span><span id="panel-wall-name">Lucid · Gelap</span>';
      const wRow = document.createElement('div');
      wRow.className = 'panel-walls';
      wRow.innerHTML = thumbMarkup();
      palPanel.appendChild(wHead);
      palPanel.appendChild(wRow);
    }

    const syncWallThumbs = () => {
      const mode = getThemeMode();
      $$('[data-wall-pick]').forEach(b => {
        const w = WALLS.find(x => x.id === b.dataset.wallPick);
        const img = b.querySelector('img');
        if (w && img) {
          const s = wallSrcFor(w, mode);
          if (s && img.getAttribute('src') !== s) img.src = s;
        }
      });
    };

    const applyWallpaper = (id, announce = false) => {
      const w = WALLS.find(x => x.id === id) || WALLS[0];
      const mode = getThemeMode();
      const src = wallSrcFor(w, mode);
      document.documentElement.dataset.wall = w.id;
      try { localStorage.setItem('rp-wall', w.id); } catch (_) {}
      if (bgWallImg && src) {
        if (bgWallImg.getAttribute('src') !== src) bgWallImg.src = src;
        bgWallImg.classList.add('show');
      }
      const prevImg = $('#dw-wall-preview', wall);
      if (prevImg && src) {
        if (prevImg.getAttribute('src') !== src) prevImg.src = src;
        prevImg.classList.add('show');
      }
      syncWallThumbs();
      $$('[data-wall-pick]').forEach(b => b.classList.toggle('active', b.dataset.wallPick === w.id));
      const modeLabel = mode === 'light' ? 'Terang' : 'Gelap';
      const wallLabel = `${w.name} · ${modeLabel}`;
      const wn = $('#panel-wall-name');
      if (wn) wn.textContent = wallLabel;
      const dwt = $('#dw-wall-title', wall);
      if (dwt) dwt.textContent = w.name;
      const dwm = $('#dw-wall-mode', wall);
      if (dwm) dwm.textContent = modeLabel;
      if (announce) showToast(`Wallpaper · ${w.name} (${modeLabel})`);
    };

    const pickWallpaperTheme = (id, event) => {
      const w = WALLS.find(x => x.id === id) || WALLS[0];
      const modeLabel = getThemeMode() === 'light' ? 'Terang' : 'Gelap';
      if (document.documentElement.getAttribute('data-palette') !== w.id) {
        document.dispatchEvent(new CustomEvent('rp:set-palette', { detail: { id: w.id, event } }));
        showToast(`Tema & Wallpaper · ${w.name} (${modeLabel})`);
      } else {
        applyWallpaper(w.id, true);
      }
    };

    const stepWallpaper = (dir, event) => {
      const cur = document.documentElement.dataset.wall || WALLS[0].id;
      const idx = Math.max(0, WALLS.findIndex(x => x.id === cur));
      const next = WALLS[(idx + dir + WALLS.length) % WALLS.length];
      pickWallpaperTheme(next.id, event);
    };
    $('#dw-wall-prev', wall)?.addEventListener('click', e => {
      jelly(e.currentTarget, 0.1, 0.55);
      stepWallpaper(-1, e);
    });
    $('#dw-wall-next', wall)?.addEventListener('click', e => {
      jelly(e.currentTarget, 0.1, 0.55);
      stepWallpaper(1, e);
    });

    // Draggable desktop widgets with viewport bounds clamping & localStorage persistence
    const dwCards = $$('[data-dw-drag]', wall);
    const dwPos = {};
    let dwTopZ = 10;
    const loadDwPos = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('rp-dw-pos-v3') || '{}');
        dwCards.forEach(c => {
          const id = c.dataset.dwDrag;
          const p = saved[id];
          if (Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
            dwPos[id] = [p[0], p[1]];
            c.style.setProperty('--wx', `${p[0].toFixed(1)}px`);
            c.style.setProperty('--wy', `${p[1].toFixed(1)}px`);
          } else {
            dwPos[id] = [0, 0];
          }
        });
      } catch (_) {
        dwCards.forEach(c => { dwPos[c.dataset.dwDrag] = [0, 0]; });
      }
    };
    const saveDwPos = () => {
      try { localStorage.setItem('rp-dw-pos-v3', JSON.stringify(dwPos)); } catch (_) {}
    };
    const clampAllDw = () => {
      const padX = 16, padTop = 76, padBot = 86;
      const vw = window.innerWidth, vh = window.innerHeight;
      dwCards.forEach(c => {
        const id = c.dataset.dwDrag;
        const [cx, cy] = dwPos[id] || [0, 0];
        const r = c.getBoundingClientRect();
        if (!r.width || !r.height) return;
        let nx = cx, ny = cy;
        if (r.left < padX) nx += (padX - r.left);
        else if (r.right > vw - padX) nx -= (r.right - (vw - padX));
        if (r.top < padTop) ny += (padTop - r.top);
        else if (r.bottom > vh - padBot) ny -= (r.bottom - (vh - padBot));
        if (Math.abs(nx - cx) > 0.5 || Math.abs(ny - cy) > 0.5) {
          dwPos[id] = [nx, ny];
          c.style.setProperty('--wx', `${nx.toFixed(1)}px`);
          c.style.setProperty('--wy', `${ny.toFixed(1)}px`);
        }
      });
    };
    loadDwPos();
    const ensureGuides = () => {
      let grid = $('.dw-grid-overlay', wall);
      if (!grid) {
        grid = document.createElement('div');
        grid.className = 'dw-grid-overlay';
        grid.setAttribute('aria-hidden', 'true');
        wall.insertBefore(grid, wall.firstChild);
      }
      let guides = $('.dw-guides', wall);
      if (!guides) {
        guides = document.createElement('div');
        guides.className = 'dw-guides';
        guides.setAttribute('aria-hidden', 'true');
        guides.innerHTML = '<div class="dw-guide dw-guide-x"></div><div class="dw-guide dw-guide-y"></div>';
        wall.appendChild(guides);
      }
      let hud = $('.dw-drag-hud', wall);
      if (!hud) {
        hud = document.createElement('div');
        hud.className = 'dw-drag-hud';
        hud.setAttribute('aria-hidden', 'true');
        wall.appendChild(hud);
      }
      return {
        gx: $('.dw-guide-x', guides),
        gy: $('.dw-guide-y', guides),
        hud
      };
    };
    const { gx: guideXEl, gy: guideYEl, hud: dragHudEl } = ensureGuides();
    const GRID_STEP = 16;
    const SNAP_GUIDE = 8;
    const WIDGET_GAP = 14;
    dwCards.forEach(card => {
      card.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('button, a, input')) return;
        const id = card.dataset.dwDrag;
        const [startOx, startOy] = dwPos[id] || [0, 0];
        const r = card.getBoundingClientRect();
        const cardW = r.width;
        const cardH = r.height;
        const baseLeft = r.left - startOx;
        const baseTop = r.top - startOy;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const padX = 16, padTop = 76, padBot = 86;
        const minX = startOx + (padX - r.left);
        const maxX = startOx + (vw - padX - r.right);
        const minY = startOy + (padTop - r.top);
        const maxY = startOy + (vh - padBot - r.bottom);

        const xTargets = [{ val: vw / 2 - cardW / 2, guide: vw / 2 }];
        const yTargets = [{ val: vh / 2 - cardH / 2, guide: vh / 2 }];
        dwCards.forEach(other => {
          if (other === card) return;
          const o = other.getBoundingClientRect();
          if (!o.width || !o.height) return;
          xTargets.push(
            { val: o.left, guide: o.left },
            { val: o.right - cardW, guide: o.right },
            { val: o.left + o.width / 2 - cardW / 2, guide: o.left + o.width / 2 },
            { val: o.right + WIDGET_GAP, guide: o.right + WIDGET_GAP },
            { val: o.left - WIDGET_GAP - cardW, guide: o.left - WIDGET_GAP }
          );
          yTargets.push(
            { val: o.top, guide: o.top },
            { val: o.bottom - cardH, guide: o.bottom },
            { val: o.top + o.height / 2 - cardH / 2, guide: o.top + o.height / 2 },
            { val: o.bottom + WIDGET_GAP, guide: o.bottom + WIDGET_GAP },
            { val: o.top - WIDGET_GAP - cardH, guide: o.top - WIDGET_GAP }
          );
        });

        const sx = e.clientX, sy = e.clientY;
        let curX = startOx, curY = startOy;
        dwTopZ += 1;
        card.style.zIndex = String(dwTopZ);
        card.classList.add('is-dragging');
        wall.classList.add('is-dragging-any');
        if (dragHudEl) {
          dragHudEl.innerHTML = `<span>X ${Math.round(r.left)} · Y ${Math.round(r.top)}</span><span class="tag">Grid 16px</span>`;
        }
        try { card.setPointerCapture(e.pointerId); } catch (_) {}

        const onMove = ev => {
          const rawX = Math.max(minX, Math.min(maxX, startOx + (ev.clientX - sx)));
          const rawY = Math.max(minY, Math.min(maxY, startOy + (ev.clientY - sy)));
          const rawLeft = baseLeft + rawX;
          const rawTop = baseTop + rawY;
          let gX = null, gY = null;

          if (!ev.altKey) {
            let bestX = null, bestDX = SNAP_GUIDE + 0.1;
            for (const t of xTargets) {
              const d = Math.abs(rawLeft - t.val);
              if (d < bestDX) {
                const candOx = t.val - baseLeft;
                if (candOx >= minX - 0.5 && candOx <= maxX + 0.5) {
                  bestDX = d;
                  bestX = t;
                }
              }
            }
            if (bestX) {
              curX = Math.max(minX, Math.min(maxX, bestX.val - baseLeft));
              gX = bestX.guide;
            } else {
              const snappedLeft = Math.round(rawLeft / GRID_STEP) * GRID_STEP;
              curX = Math.max(minX, Math.min(maxX, snappedLeft - baseLeft));
            }

            let bestY = null, bestDY = SNAP_GUIDE + 0.1;
            for (const t of yTargets) {
              const d = Math.abs(rawTop - t.val);
              if (d < bestDY) {
                const candOy = t.val - baseTop;
                if (candOy >= minY - 0.5 && candOy <= maxY + 0.5) {
                  bestDY = d;
                  bestY = t;
                }
              }
            }
            if (bestY) {
              curY = Math.max(minY, Math.min(maxY, bestY.val - baseTop));
              gY = bestY.guide;
            } else {
              const snappedTop = Math.round(rawTop / GRID_STEP) * GRID_STEP;
              curY = Math.max(minY, Math.min(maxY, snappedTop - baseTop));
            }
          } else {
            curX = rawX;
            curY = rawY;
          }

          card.style.setProperty('--wx', `${curX.toFixed(1)}px`);
          card.style.setProperty('--wy', `${curY.toFixed(1)}px`);
          if (guideXEl) {
            if (gX !== null) {
              guideXEl.style.setProperty('--gx', `${gX.toFixed(1)}px`);
              guideXEl.classList.add('show');
            } else {
              guideXEl.classList.remove('show');
            }
          }
          if (guideYEl) {
            if (gY !== null) {
              guideYEl.style.setProperty('--gy', `${gY.toFixed(1)}px`);
              guideYEl.classList.add('show');
            } else {
              guideYEl.classList.remove('show');
            }
          }
          if (dragHudEl) {
            const fx = Math.round(baseLeft + curX);
            const fy = Math.round(baseTop + curY);
            const tag = ev.altKey ? 'Bebas' : (gX !== null || gY !== null ? 'Sejajar' : 'Grid 16px');
            dragHudEl.innerHTML = `<span>X ${fx} · Y ${fy}</span><span class="tag">${tag}</span>`;
          }
        };
        const onEnd = () => {
          card.classList.remove('is-dragging');
          wall.classList.remove('is-dragging-any');
          guideXEl?.classList.remove('show');
          guideYEl?.classList.remove('show');
          try { card.releasePointerCapture(e.pointerId); } catch (_) {}
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerup', onEnd);
          card.removeEventListener('pointercancel', onEnd);
          dwPos[id] = [curX, curY];
          saveDwPos();
        };
        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerup', onEnd);
        card.addEventListener('pointercancel', onEnd);
      });
    });
    const resetDwPositions = () => {
      dwCards.forEach(c => {
        const id = c.dataset.dwDrag;
        dwPos[id] = [0, 0];
        c.style.setProperty('--wx', '0px');
        c.style.setProperty('--wy', '0px');
        c.style.zIndex = '';
      });
      try { localStorage.removeItem('rp-dw-pos-v3'); } catch (_) {}
      showToast('Posisi widget diatur ulang');
    };
    wall.addEventListener('dblclick', e => {
      if (e.target.closest('.dw-card')) return;
      resetDwPositions();
    });
    document.addEventListener('rp:dw-reset', resetDwPositions);
    window.addEventListener('resize', () => {
      if (document.documentElement.classList.contains('win-minimized')) clampAllDw();
    }, { passive: true });

    // Bottom-to-Top Icon Sweep + Periodic GPU Micro-Pill Highlights (60/120fps)
    const greetCard = $('.dw-w-greet', wall);
    const greetBtn = $('#dw-greet-ico', wall);
    const greetCapsule = $('#dw-greet-capsule', wall);
    const greetPillText = $('#dw-greet-pill-text', wall);
    if (greetCard && greetBtn) {
      const greetRows = [
        $('.dw-greet-foot', greetCard),
        $('.dw-greet-note', greetCard),
        $('.dw-gt-wave', greetCard),
        $('.dw-gt-line', greetCard)
      ].filter(Boolean);
      const microPhrases = ['12 Proyek', 'Open to Collab', 'Software Engineer', 'Halo!'];
      let greetRaf = null;
      let gMicroIdx = 0;
      let gPillTimers = [];
      let gPillInterval = null;

      const setPillPhrase = text => {
        if (!greetPillText || !greetCapsule) return;
        greetCapsule.style.transition = 'none';
        greetPillText.textContent = text;
        const tw = Math.ceil(greetPillText.scrollWidth || 100);
        greetCapsule.style.setProperty('--pill-w', `${48 + tw}px`);
        void greetCapsule.offsetWidth;
        greetCapsule.style.transition = '';
      };

      const stopAmbientPill = () => {
        gPillTimers.forEach(t => clearTimeout(t));
        gPillTimers = [];
        if (gPillInterval) { clearInterval(gPillInterval); gPillInterval = null; }
        greetBtn.classList.remove('is-pill');
      };

      const showNextMicroPill = () => {
        if (!document.documentElement.classList.contains('win-minimized')) return;
        if (greetCard.classList.contains('is-sweeping')) return;
        if (wall.classList.contains('is-dragging-any')) return;
        setPillPhrase(microPhrases[gMicroIdx % microPhrases.length]);
        gMicroIdx += 1;
        requestAnimationFrame(() => {
          greetBtn.classList.add('is-pill');
          gPillTimers.push(setTimeout(() => greetBtn.classList.remove('is-pill'), 2400));
        });
      };

      const startAmbientPill = () => {
        stopAmbientPill();
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        gPillTimers.push(setTimeout(() => {
          showNextMicroPill();
          gPillInterval = setInterval(showNextMicroPill, 5800);
        }, 1400));
      };

      const clearGreetInline = () => {
        greetCard.classList.remove('is-sweeping');
        greetBtn.style.transform = '';
        greetBtn.style.opacity = '';
        greetRows.forEach(row => {
          row.style.opacity = '';
          row.style.transform = '';
          if (row.classList.contains('dw-greet-foot')) row.style.removeProperty('--foot-line');
        });
      };

      const stageGreetBottom = () => {
        if (greetRaf) { cancelAnimationFrame(greetRaf); greetRaf = null; }
        stopAmbientPill();
        greetCard.classList.add('is-sweeping');
        greetRows.forEach(row => {
          row.style.opacity = '0';
          row.style.transform = 'translate3d(0, 14px, 0)';
          if (row.classList.contains('dw-greet-foot')) row.style.setProperty('--foot-line', '0');
        });
      };

      const playGreetSweep = () => {
        if (greetRaf) { cancelAnimationFrame(greetRaf); greetRaf = null; }
        stopAmbientPill();
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          clearGreetInline();
          return;
        }
        clearGreetInline();
        const icoRect = greetBtn.getBoundingClientRect();
        const scaleF = (icoRect.height || 48) / 48;
        const icoTop = icoRect.top;
        const icoH = 48;
        const rowMetrics = greetRows.map(el => {
          const rr = el.getBoundingClientRect();
          return {
            el,
            isFoot: el.classList.contains('dw-greet-foot'),
            center: ((rr.top + rr.height * 0.5) - icoTop) / scaleF,
            bottom: (rr.bottom - icoTop) / scaleF
          };
        });
        const maxBottom = rowMetrics.length ? Math.max(...rowMetrics.map(m => m.bottom)) : 228;
        const minCenter = rowMetrics.length ? Math.min(...rowMetrics.map(m => m.center)) : 84;
        const startY = Math.max(168, maxBottom - icoH + 14);
        const revealSpan = Math.max(34, Math.min(50, minCenter - icoH * 0.5 - 4));
        const introMs = 200;
        const sweepMs = 1120;
        const totalMs = introMs + sweepMs;

        greetCard.classList.add('is-sweeping');
        const applyFrame = elapsed => {
          const introP = Math.max(0, Math.min(1, elapsed / introMs));
          const introE = 1 - Math.pow(1 - introP, 3);
          const u = Math.max(0, Math.min(1, (elapsed - introMs) / sweepMs));
          const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const icoY = startY * (1 - e);
          const scale = introP < 1
            ? 0.78 + 0.30 * introE
            : 1.08 - 0.08 * e + 0.03 * Math.sin(u * Math.PI);
          greetBtn.style.opacity = introP < 1 ? introE.toFixed(3) : '1';
          greetBtn.style.transform = `translate3d(0, ${icoY.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;

          const icoCenter = icoY + icoH * 0.5;
          for (const m of rowMetrics) {
            const p = Math.max(0, Math.min(1, (m.center - icoCenter) / revealSpan));
            const s = p * p * (3 - 2 * p);
            m.el.style.opacity = s.toFixed(3);
            m.el.style.transform = `translate3d(0, ${((1 - s) * 14).toFixed(2)}px, 0)`;
            if (m.isFoot) m.el.style.setProperty('--foot-line', s.toFixed(3));
          }
        };

        applyFrame(0);
        let t0 = null;
        const tick = now => {
          if (t0 === null) t0 = now;
          const elapsed = now - t0;
          applyFrame(elapsed);
          if (elapsed < totalMs) {
            greetRaf = requestAnimationFrame(tick);
          } else {
            greetRaf = null;
            clearGreetInline();
            startAmbientPill();
          }
        };
        greetRaf = requestAnimationFrame(tick);
      };

      greetBtn.addEventListener('click', e => {
        e.stopPropagation();
        playGreetSweep();
      });

      setPillPhrase(microPhrases[0]);
      let wasMin = document.documentElement.classList.contains('win-minimized');
      if (wasMin) playGreetSweep();
      else stageGreetBottom();
      new MutationObserver(() => {
        const isMin = document.documentElement.classList.contains('win-minimized');
        if (isMin && !wasMin) {
          wasMin = true;
          playGreetSweep();
        } else if (!isMin && wasMin) {
          wasMin = false;
          stageGreetBottom();
        }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    const curPal = document.documentElement.getAttribute('data-palette') || 'lucid';
    applyWallpaper(curPal, false);
    document.addEventListener('rp:palette', e => {
      if (e.detail && WALLS.some(x => x.id === e.detail)) applyWallpaper(e.detail, false);
    });
    document.addEventListener('rp:theme', () => {
      const curWall = document.documentElement.dataset.wall || document.documentElement.getAttribute('data-palette') || 'lucid';
      applyWallpaper(curWall, false);
    });
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-wall-pick]');
      if (!btn) return;
      pickWallpaperTheme(btn.dataset.wallPick, e);
      jelly(btn, 0.1, 0.55);
    });

    // Add minimize icon button next to maximize in .win-right
    const winRight = $('.win-right', winBar);
    const maxIconBtn = winRight?.querySelector('[data-win-max]');
    if (winRight && maxIconBtn && !winRight.querySelector('[data-win-min]')) {
      const minBtn = document.createElement('button');
      minBtn.type = 'button';
      minBtn.className = 'win-btn';
      minBtn.setAttribute('data-win-min', '');
      minBtn.title = 'Perkecil jendela';
      minBtn.setAttribute('aria-label', 'Perkecil jendela');
      minBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>';
      winRight.insertBefore(minBtn, maxIconBtn);
    }

    // Repurpose yellow traffic-light dot to minimize
    const minDot = $('.win-dot.min', winBar);
    if (minDot) {
      minDot.removeAttribute('data-win-top');
      minDot.setAttribute('data-win-min', '');
      minDot.title = 'Perkecil jendela';
      minDot.setAttribute('aria-label', 'Perkecil jendela');
    }

    // Damped cursor parallax for desktop wallpaper (runs only while minimized)
    const dwLayers = $$('[data-dw]', wall);
    let dwTx = 0, dwTy = 0, dwCx = 0, dwCy = 0, dwRaf = null;
    const paintDw = () => {
      dwCx += (dwTx - dwCx) * 0.09;
      dwCy += (dwTy - dwCy) * 0.09;
      dwLayers.forEach(el => {
        const d = Number(el.dataset.dw) || 0;
        const r = Number(el.dataset.rot) || 0;
        const rx = dwCx * d, ry = dwCy * d;
        const tilt = r + dwCx * (d * 0.14);
        el.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      });
      if (bgWallImg) {
        bgWallImg.style.transform = `translate3d(${(-dwCx * 12).toFixed(2)}px, ${(-dwCy * 10).toFixed(2)}px, 0) scale(1.03)`;
      }
      if (document.documentElement.classList.contains('win-minimized') && (Math.abs(dwTx - dwCx) > 0.002 || Math.abs(dwTy - dwCy) > 0.002)) {
        dwRaf = requestAnimationFrame(paintDw);
      } else {
        dwRaf = null;
      }
    };
    const resetDw = () => {
      dwTx = 0; dwTy = 0; dwCx = 0; dwCy = 0;
      dwLayers.forEach(el => {
        const r = Number(el.dataset.rot) || 0;
        el.style.transform = `translate3d(0, 0, 0) rotate(${r}deg)`;
      });
      if (bgWallImg) bgWallImg.style.transform = 'translate3d(0, 0, 0) scale(1.03)';
    };
    resetDw();
    window.addEventListener('pointermove', e => {
      if (!document.documentElement.classList.contains('win-minimized') || prefersReduced()) return;
      dwTx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      dwTy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      if (!dwRaf) dwRaf = requestAnimationFrame(paintDw);
    }, { passive: true });

    const syncMaxState = () => {
      const isMax = document.documentElement.classList.contains('win-maximized');
      maxBtns.forEach(btn => {
        if (btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', String(isMax));
      });
    };

    let winMaxAnim = null;
    let winMinAnim = null;
    let minToken = 0;
    let minStartP = 0;
    let minEndP = 0;
    let suctionGeom = null;
    let dockHitTimer = null;
    let dockGulpTimer = null;

    const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
    const smootherstep = t => t * t * t * (t * (t * 6 - 15) + 10);

    const findDockTarget = () => {
      const list = [
        $('.dock-item.active'),
        $('.mobile-nav a.active, .mobile-nav button.active'),
        $('.dock'),
        $('.mobile-nav')
      ];
      return list.find(el => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }) || null;
    };

    const getDockRestCenter = el => {
      if (!el) return null;
      const dock = el.closest('.dock, .mobile-nav');
      if (dock && el !== dock) {
        const dr = dock.getBoundingClientRect();
        if (dr.width > 0 && dr.height > 0) {
          return {
            x: dr.left + el.offsetLeft + el.offsetWidth / 2,
            y: dr.top + el.offsetTop + el.offsetHeight / 2
          };
        }
      }
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    const measureSuctionGeom = (win, dockTarget) => {
      if (!win) return { ox: 50, dx: 0, dy: 44 };
      const wr = win.getBoundingClientRect();
      const center = getDockRestCenter(dockTarget);
      if (!wr.width || !wr.height || !center) return { ox: 50, dx: 0, dy: 44 };
      const rawOx = ((center.x - wr.left) / wr.width) * 100;
      const ox = Math.max(8, Math.min(92, rawOx));
      const anchorX = wr.left + (ox / 100) * wr.width;
      return { ox, dx: center.x - anchorX, dy: center.y - wr.bottom };
    };

    const sampleGenieFrame = (geom, p) => {
      const ox = geom.ox;
      const slice = y => {
        const pull = smootherstep(clamp01((p * 1.46 - (1 - y) * 0.42) / 0.62)) * 0.95;
        return {
          l: (ox * pull).toFixed(2),
          r: (100 - (100 - ox) * pull).toFixed(2)
        };
      };
      const s0 = slice(0), s1 = slice(0.25), s2 = slice(0.5), s3 = slice(0.75), s4 = slice(1);
      const clipPath = `polygon(${s0.l}% 0%, ${s0.r}% 0%, ${s1.r}% 25%, ${s2.r}% 50%, ${s3.r}% 75%, ${s4.r}% 100%, ${s4.l}% 100%, ${s3.l}% 75%, ${s2.l}% 50%, ${s1.l}% 25%)`;

      const tx = geom.dx * smootherstep(clamp01(p / 0.52));
      const ty = geom.dy * smootherstep(clamp01(p / 0.44));
      const drain = smootherstep(clamp01((p - 0.12) / 0.88));
      const sy = 1 - 0.95 * drain;
      const sx = 1 - 0.86 * smootherstep(clamp01((p - 0.24) / 0.76));
      const op = 1 - smootherstep(clamp01((p - 0.72) / 0.28));

      return {
        clipPath,
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
        opacity: Number(op.toFixed(3))
      };
    };

    const buildGenieKeyframes = (geom, startP, endP, wantMin, steps = 18) => {
      const frames = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const eased = wantMin ? smootherstep(u) : (1 - Math.pow(1 - u, 3.2));
        const p = startP + (endP - startP) * eased;
        frames.push({ offset: u, ...sampleGenieFrame(geom, p) });
      }
      return frames;
    };

    const clearSuctionInline = win => {
      if (!win) return;
      win.style.transformOrigin = '';
      win.style.clipPath = '';
      win.style.transform = '';
      win.style.opacity = '';
    };

    const pulseDockIcon = (el, mode) => {
      if (!el || prefersReduced() || typeof el.animate !== 'function') return;
      if (mode === 'gulp') {
        el.animate([
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
          { transform: 'translate3d(0, 3px, 0) scale(1.22, 0.80)', offset: 0.34 },
          { transform: 'translate3d(0, -2px, 0) scale(0.94, 1.09)', offset: 0.66 },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' }
        ], { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        el.classList.remove('suck-hit');
        void el.offsetWidth;
        el.classList.add('suck-hit');
        clearTimeout(dockHitTimer);
        dockHitTimer = setTimeout(() => el.classList.remove('suck-hit'), 440);
      } else {
        el.animate([
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
          { transform: 'translate3d(0, 2px, 0) scale(1.14, 0.86)', offset: 0.28 },
          { transform: 'translate3d(0, -4px, 0) scale(0.92, 1.12)', offset: 0.64 },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' }
        ], { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      }
    };

    const setMinimized = wantMin => {
      const root = document.documentElement;
      const isMin = root.classList.contains('win-minimized');
      const isAnimating = Boolean(winMinAnim);
      if (wantMin === isMin && !isAnimating) return;

      const win = $('main');
      const reduce = prefersReduced();
      if (document.activeElement && document.activeElement.closest?.('.win-bar')) {
        document.activeElement.blur();
      }
      if (winMaxAnim) { winMaxAnim.cancel(); winMaxAnim = null; }
      clearTimeout(dockGulpTimer);

      const dockTarget = findDockTarget();
      if (!win || reduce || typeof win.animate !== 'function') {
        minToken += 1;
        if (winMinAnim) { winMinAnim.cancel(); winMinAnim = null; }
        clearSuctionInline(win);
        root.classList.remove('win-minimizing');
        if (wantMin) {
          if (root.classList.contains('win-maximized')) {
            root.classList.remove('win-maximized');
            try { sessionStorage.setItem('rp-win-max', '0'); } catch (_) {}
            syncMaxState();
          }
          root.classList.add('win-minimized');
          minStartP = 1; minEndP = 1;
        } else {
          root.classList.remove('win-minimized');
          if (dwRaf) { cancelAnimationFrame(dwRaf); dwRaf = null; }
          resetDw();
          minStartP = 0; minEndP = 0;
        }
        return;
      }

      const token = ++minToken;
      let startP = isMin ? 1 : 0;

      if (isAnimating) {
        const prog = clamp01(winMinAnim.effect?.getComputedTiming?.()?.progress ?? 1);
        const prevWantMin = minEndP > minStartP;
        const prevEased = prevWantMin ? smootherstep(prog) : (1 - Math.pow(1 - prog, 3.2));
        startP = clamp01(minStartP + (minEndP - minStartP) * prevEased);
        winMinAnim.cancel();
        winMinAnim = null;
      } else {
        if (typeof win.getAnimations === 'function') {
          win.getAnimations().forEach(a => a.cancel());
        }
        clearSuctionInline(win);
        suctionGeom = measureSuctionGeom(win, dockTarget);
      }

      const geom = suctionGeom || measureSuctionGeom(win, dockTarget);
      suctionGeom = geom;

      const endP = wantMin ? 1 : 0;
      const dist = Math.abs(endP - startP);
      const dur = Math.max(160, Math.round((wantMin ? 520 : 540) * Math.max(0.32, dist)));
      minStartP = startP;
      minEndP = endP;

      win.style.transformOrigin = `${geom.ox.toFixed(2)}% 100%`;
      root.classList.add('win-minimizing');

      if (wantMin) {
        root.classList.add('win-minimized');
        dockGulpTimer = setTimeout(() => {
          if (token === minToken) pulseDockIcon(dockTarget, 'gulp');
        }, Math.round(dur * 0.68));
      } else {
        root.classList.remove('win-minimized');
        if (dwRaf) { cancelAnimationFrame(dwRaf); dwRaf = null; }
        resetDw();
        if (startP > 0.65) pulseDockIcon(dockTarget, 'launch');
      }

      const keyframes = buildGenieKeyframes(geom, startP, endP, wantMin, 18);
      const anim = win.animate(keyframes, { duration: dur, easing: 'linear', fill: 'both' });
      winMinAnim = anim;

      anim.onfinish = () => {
        if (token !== minToken) return;
        root.classList.remove('win-minimizing');
        if (wantMin && root.classList.contains('win-maximized')) {
          root.classList.remove('win-maximized');
          try { sessionStorage.setItem('rp-win-max', '0'); } catch (_) {}
          syncMaxState();
        }
        anim.cancel();
        clearSuctionInline(win);
        winMinAnim = null;
        suctionGeom = null;
        minStartP = endP;
        minEndP = endP;
      };
    };

    const toggleMaximize = () => {
      if (document.documentElement.classList.contains('win-minimized')) {
        setMinimized(false);
        return;
      }
      const win = $('main');
      const reduce = prefersReduced();
      if (document.activeElement && document.activeElement.closest?.('.win-bar')) {
        document.activeElement.blur();
      }
      let first = null;
      if (win && !reduce && typeof win.animate === 'function') {
        first = win.getBoundingClientRect();
        if (winMaxAnim) { winMaxAnim.cancel(); winMaxAnim = null; }
      }
      const isMax = document.documentElement.classList.toggle('win-maximized');
      try { sessionStorage.setItem('rp-win-max', isMax ? '1' : '0'); } catch (_) {}
      syncMaxState();

      if (win && first && !reduce) {
        document.documentElement.classList.add('win-morphing');
        const last = win.getBoundingClientRect();
        const dx = (first.left + first.width / 2) - (last.left + last.width / 2);
        const dy = (first.top + first.height / 2) - (last.top + last.height / 2);
        const sx = first.width / Math.max(1, last.width);
        const sy = first.height / Math.max(1, last.height);
        win.style.transformOrigin = '50% 50%';
        winMaxAnim = win.animate([
          { transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' }
        ], {
          duration: 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
        });
        const cleanup = () => {
          win.style.transformOrigin = '';
          document.documentElement.classList.remove('win-morphing');
          winMaxAnim = null;
        };
        winMaxAnim.onfinish = cleanup;
        winMaxAnim.oncancel = cleanup;
      }

      showToast(isMax ? 'Mode layar penuh · Hover atas atau tekan Esc untuk keluar' : 'Ukuran window dipulihkan');
    };

    syncMaxState();
    maxBtns.forEach(btn => btn.addEventListener('click', toggleMaximize));
    $$('[data-win-min]', winBar).forEach(btn => btn.addEventListener('click', () => setMinimized(true)));
    $('#dw-restore')?.addEventListener('click', () => {
      jelly($('#dw-restore'), 0.06, 0.5);
      setMinimized(false);
    });

    // Clicking the currently active dock icon or active top-nav link toggles minimize/restore
    const activeDock = $('.dock-item.active');
    if (activeDock) {
      activeDock.addEventListener('click', e => {
        e.preventDefault();
        setMinimized(!document.documentElement.classList.contains('win-minimized'));
      });
    }
    const activeNav = $('.pg-link.active');
    if (activeNav) {
      activeNav.addEventListener('click', e => {
        if (document.documentElement.classList.contains('win-minimized')) {
          e.preventDefault();
          setMinimized(false);
        }
      });
    }

    winBar.addEventListener('dblclick', e => {
      if (e.target.closest('a, button')) return;
      toggleMaximize();
    });

    topBtns.forEach(btn => {
      if (btn.hasAttribute('data-win-min')) return;
      btn.addEventListener('click', () => {
        winBody?.scrollTo({ top: 0, behavior: 'smooth' });
        jelly(btn, 0.14, 0.6);
      });
    });

    // Expanding Top-Left ZX Utility Bar (Desktop · Penuh · Reset · Suara)
    const brandAnchor = $('#brand-home') || $('.bar-left a.pill.start');
    let zxBar = null;
    let setZxOpen = () => {};
    if (brandAnchor && brandAnchor.parentNode) {
      const slot = document.createElement('div');
      slot.className = 'zx-slot';
      slot.innerHTML = `
        <div class="pill zx-bar" id="zx-bar">
          <button type="button" class="zx-trigger" id="zx-trigger" aria-expanded="false" aria-controls="zx-tray" title="Menu Kontrol Cepat" aria-label="Buka bar kontrol cepat">
            <svg class="brand-orbit zx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3.5" y="3.5" width="7" height="7" rx="2.2" />
              <rect x="13.5" y="3.5" width="7" height="7" rx="2.2" />
              <rect x="3.5" y="13.5" width="7" height="7" rx="2.2" />
              <circle cx="17" cy="17" r="3.5" fill="currentColor" stroke="none" />
            </svg>
          </button>
          <div class="zx-tray" id="zx-tray" role="toolbar" aria-label="Kontrol desktop dan utilitas">
            <span class="zx-div" aria-hidden="true"></span>
            <button type="button" class="zx-act" id="zx-desktop" title="Tampilkan Desktop / Window" aria-label="Tampilkan Desktop atau Window">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4"/></svg>
              <span>Desktop</span>
            </button>
            <button type="button" class="zx-act" id="zx-full" title="Mode Layar Penuh" aria-label="Toggle mode layar penuh">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
              <span>Penuh</span>
            </button>
            <button type="button" class="zx-act" id="zx-reset" title="Atur ulang posisi widget" aria-label="Atur ulang posisi widget">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
              <span>Reset</span>
            </button>
            <button type="button" class="zx-act" id="zx-sound" title="Suara UI Aktif/Mati" aria-label="Toggle suara UI">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path class="zx-snd-wave" d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/><path class="zx-snd-x" d="M22 9l-6 6M16 9l6 6"/></svg>
              <span>Suara</span>
            </button>
          </div>
        </div>`;
      brandAnchor.replaceWith(slot);

      zxBar = $('#zx-bar', slot);
      const zxTrigger = $('#zx-trigger', slot);
      const zxTray = $('#zx-tray', slot);
      const zxDesktop = $('#zx-desktop', slot);
      const zxFull = $('#zx-full', slot);
      const zxReset = $('#zx-reset', slot);
      const zxSound = $('#zx-sound', slot);

      const measureZxWidth = () => {
        if (!zxBar || !zxTray) return;
        const trigW = zxTrigger ? zxTrigger.offsetWidth : 46;
        const fullW = trigW + Math.ceil(zxTray.scrollWidth) + 4;
        const maxW = Math.max(trigW + 4, window.innerWidth - 28);
        zxBar.style.setProperty('--zx-w', `${Math.min(fullW, maxW)}px`);
      };

      const syncZxStates = () => {
        const isMin = document.documentElement.classList.contains('win-minimized');
        const isMax = document.documentElement.classList.contains('win-maximized');
        zxDesktop?.classList.toggle('is-on', isMin);
        zxDesktop?.setAttribute('aria-pressed', String(isMin));
        zxFull?.classList.toggle('is-on', isMax);
        zxFull?.setAttribute('aria-pressed', String(isMax));
        zxSound?.classList.toggle('is-muted', audioMuted);
        zxSound?.classList.toggle('is-on', !audioMuted);
        zxSound?.setAttribute('aria-pressed', String(!audioMuted));
      };

      setZxOpen = open => {
        if (!zxBar) return;
        if (open) measureZxWidth();
        zxBar.classList.toggle('open', open);
        zxTrigger?.setAttribute('aria-expanded', String(open));
      };

      zxTrigger?.addEventListener('click', e => {
        e.stopPropagation();
        const willOpen = !zxBar.classList.contains('open');
        setZxOpen(willOpen);
        playSynthTone(willOpen ? 640 : 480, 'sine', 0.11);
      });

      zxDesktop?.addEventListener('click', () => {
        const isMin = document.documentElement.classList.contains('win-minimized');
        setMinimized(!isMin);
        playSynthTone(isMin ? 660 : 440, 'sine', 0.12);
      });

      zxFull?.addEventListener('click', () => {
        setZxOpen(false);
        if (document.documentElement.classList.contains('win-minimized')) {
          setMinimized(false);
          setTimeout(() => {
            if (!document.documentElement.classList.contains('win-maximized')) toggleMaximize();
          }, 560);
        } else {
          toggleMaximize();
        }
        playSynthTone(620, 'sine', 0.12);
      });

      zxReset?.addEventListener('click', () => {
        document.dispatchEvent(new Event('rp:dw-reset'));
        zxReset.classList.remove('spin');
        void zxReset.offsetWidth;
        zxReset.classList.add('spin');
        setTimeout(() => zxReset.classList.remove('spin'), 420);
        playSynthTone(560, 'triangle', 0.12, 740);
      });

      zxSound?.addEventListener('click', () => {
        audioMuted = !audioMuted;
        try { localStorage.setItem('rp-muted', audioMuted ? '1' : '0'); } catch (_) {}
        syncZxStates();
        if (!audioMuted) playSynthTone(680, 'sine', 0.14, 920);
        showToast(audioMuted ? 'Suara UI dimatikan' : 'Suara UI aktif');
      });

      document.addEventListener('click', e => {
        if (zxBar?.classList.contains('open') && !zxBar.contains(e.target)) {
          setZxOpen(false);
        }
      });

      window.addEventListener('resize', () => {
        if (zxBar?.classList.contains('open')) measureZxWidth();
      }, { passive: true });

      new MutationObserver(syncZxStates).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });
      syncZxStates();
    }

    document.addEventListener('rp:restore-win', () => setMinimized(false));

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if ($('#projects-panel')?.classList.contains('open')) return;
        if (zxBar?.classList.contains('open')) {
          e.preventDefault();
          setZxOpen(false);
          return;
        }
        const openModal = $('dialog.modal[open]');
        if (!openModal && document.documentElement.classList.contains('win-maximized')) {
          e.preventDefault();
          toggleMaximize();
          return;
        }
        if (!openModal && document.documentElement.classList.contains('win-minimized')) {
          e.preventDefault();
          setMinimized(false);
          return;
        }
      }
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const navArrows = $$('.win-right a.win-btn');
      if (e.key === 'ArrowLeft' && navArrows[0]) {
        e.preventDefault();
        navArrows[0].click();
      } else if (e.key === 'ArrowRight' && navArrows[1]) {
        e.preventDefault();
        navArrows[1].click();
      }
    });
  }

  function initFastfetchProfile() {
    const term = $('#ff-term');
    if (!term) return;
    const tabs = $$('.ff-tab[data-ff]', term);
    const cmdText = $('#ff-cmd-text');
    const views = {
      fetch: $('#ff-view-fetch'),
      bio: $('#ff-view-bio'),
      career: $('#ff-view-career')
    };
    const cmds = {
      fetch: 'whoami --verbose',
      bio: 'cat ~/zi-exa/bio.md',
      career: 'git log --career --oneline'
    };
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.ff;
        tabs.forEach(t => {
          const active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        if (cmdText) cmdText.textContent = cmds[key] || cmds.fetch;
        Object.entries(views).forEach(([k, el]) => {
          if (!el) return;
          el.hidden = k !== key;
          if (k === key) {
            el.style.animation = 'none';
            void el.offsetWidth;
            el.style.animation = '';
          }
        });
        jelly(tab, 0.055, 0.45);
        playSynthTone(620, 'sine', 0.11);
      });
    });

    $('#pf-copy-summary', term)?.addEventListener('click', e => {
      const text = [
        'ZxiruL (@Zi-exa) — Software Engineer',
        'Fokus: Expo React Native & Supabase, Laravel 13, Bot WhatsApp (Baileys), Python & Kotlin Tools',
        'Portfolio: https://zi-exa.github.io/',
        'GitHub: https://github.com/Zi-exa'
      ].join('\n');
      navigator.clipboard?.writeText(text).catch(() => {});
      jelly(e.currentTarget, 0.06, 0.5);
      playSynthTone(760, 'sine', 0.12);
      showToast('Ringkasan profil ZxiruL disalin!');
    });

    const statsEl = $('#pf-repo-stats', term);
    if (statsEl) {
      fetch('./activity.json', { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (!data) return;
          const repos = Number(data.reposCount) || 13;
          const total = Array.isArray(data.contribs) ? data.contribs.reduce((s, c) => s + (Number(c.count) || 0), 0) : 0;
          statsEl.textContent = total > 0
            ? `${repos} Public Repos · ${total.toLocaleString('id-ID')} Kontribusi/Thn`
            : `${repos} Public Repos · 4 ★ Stars`;
        })
        .catch(() => {});
    }
  }

  function initGitHubActivity() {
    const root = $('#gh-activity');
    if (!root) return;

    const GH_USER = 'Zi-exa';
    const CACHE_KEY = 'rp-gh-activity-v2';
    const CACHE_TTL = 2 * 60 * 1000;
    const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    const heatmapEl = $('#gh-heatmap', root);
    const monthsEl = $('#gh-months', root);
    const totalEl = $('#gh-total-contrib', root);
    const reposStatEl = $('#gh-stat-repos', root);
    const streakEl = $('#gh-stat-streak', root);
    const peakEl = $('#gh-stat-peak', root);
    const readoutEl = $('#gh-cell-readout', root);
    const feedEl = $('#gh-feed-list', root);
    const feedSubEl = $('#gh-feed-sub', root);
    const statusPill = $('#gh-status-pill', root);
    const statusText = $('#gh-status-text', root);
    const refreshBtn = $('#gh-refresh', root);
    const filterBtns = $$('.gh-filter[data-gh-filter]', root);

    let activeFilter = 'all';
    let currentEvents = [];

    const pad2 = n => String(n).padStart(2, '0');
    const toLocalIso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

    const fmtDateId = iso => {
      const [y, m, d] = iso.split('-').map(Number);
      if (!y || !m || !d) return iso;
      return `${d} ${MONTHS_ID[m - 1]} ${y}`;
    };

    const fmtRelativeId = iso => {
      if (!iso) return '';
      const ts = Date.parse(iso);
      if (Number.isNaN(ts)) return iso;
      const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
      if (diffSec < 60) return 'Baru saja';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m lalu`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j lalu`;
      const days = Math.floor(diffSec / 86400);
      if (days < 30) return `${days}h lalu`;
      const d = new Date(ts);
      return `${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
    };

    const esc = str => String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const buildFallbackContribs = () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const totalDays = 52 * 7;
      const start = new Date(today);
      start.setDate(start.getDate() - (totalDays - 1));
      const sprintMonths = { 2: 0.72, 4: 0.56, 8: 0.62, 9: 0.88, 11: 0.92 };
      const list = [];
      for (let i = 0; i < totalDays; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const m = d.getMonth();
        const iso = toLocalIso(d);
        const h = ((i * 2654435761) >>> 0) % 100;
        const boost = sprintMonths[m] || 0.28;
        let count = 0;
        if (h < boost * 58) {
          const r = ((i * 1103515245 + 12345) >>> 0) % 100;
          count = r > 86 ? 6 : r > 66 ? 4 : r > 38 ? 2 : 1;
        }
        const level = count === 0 ? 0 : count >= 6 ? 4 : count >= 4 ? 3 : count >= 2 ? 2 : 1;
        list.push({ date: iso, count, level });
      }
      return list;
    };

    const FALLBACK_EVENTS = [
      { kind: 'push', repo: 'wa-muse-bridge', branch: 'main', count: 1, msg: 'Ikat tugas panel ke job WA dengan bukti kata kunci judul', time: 'Des 2026', ts: Date.parse('2026-12-25T07:24:40Z'), url: 'https://github.com/Zi-exa/wa-muse-bridge/commit/c871bcf' },
      { kind: 'push', repo: 'wa-muse-bridge', branch: 'main', count: 1, msg: 'Ikat tugas panel global ke grup lewat job WA terakhir', time: 'Des 2026', ts: Date.parse('2026-12-25T02:56:54Z'), url: 'https://github.com/Zi-exa/wa-muse-bridge/commit/fd4fee5' },
      { kind: 'push', repo: 'wa-muse-bridge', branch: 'main', count: 1, msg: 'Diagnosis HTML baris penuh dan screenshot sesudah Edit in chat', time: 'Des 2026', ts: Date.parse('2026-12-25T02:53:49Z'), url: 'https://github.com/Zi-exa/wa-muse-bridge/commit/668f136' },
      { kind: 'push', repo: 'track-resi', branch: 'main', count: 4, msg: 'feat: impor 2 jalur Seller Center (.xlsx/.csv) & verifikasi scan barcode', time: 'Des 2026', ts: Date.parse('2026-12-02T00:38:53Z'), url: 'https://github.com/Zi-exa/track-resi' },
      { kind: 'repo', repo: 'sunan-notifier-releases', branch: 'v1.4.0', count: 1, msg: 'Rilis APK publik & manifest pembaruan otomatis SUNAN Notifier', time: 'Okt 2026', ts: Date.parse('2026-10-14T14:10:29Z'), url: 'https://github.com/Zi-exa/sunan-notifier-releases' },
      { kind: 'push', repo: 'sunan-notifier-workspace', branch: 'main', count: 5, msg: 'feat: Supabase Edge Functions poll & quiet hours WIB untuk FCM Push', time: 'Okt 2026', ts: Date.parse('2026-10-14T16:57:04Z'), url: 'https://github.com/Zi-exa/sunan-notifier-workspace' },
      { kind: 'push', repo: 'sunan-notifier-mobile', branch: 'main', count: 2, msg: 'fix: sinkronisasi jadwal kuis & deadline H-1 pada Expo RN', time: 'Okt 2026', ts: Date.parse('2026-10-14T16:56:56Z'), url: 'https://github.com/Zi-exa/sunan-notifier-mobile' },
      { kind: 'repo', repo: 'LabelPrinter420B', branch: 'main', count: 1, msg: 'Inisialisasi utilitas cetak label pengiriman printer thermal 420B (Kotlin)', time: 'Sep 2026', ts: Date.parse('2026-09-24T21:16:12Z'), url: 'https://github.com/Zi-exa/LabelPrinter420B' }
    ];

    const EVENT_ICONS = {
      push: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M3 12h6M15 12h6"/></svg>',
      repo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>'
    };

    const renderHeatmap = contribs => {
      if (!heatmapEl || !contribs || !contribs.length) return;
      const slice = contribs.slice(-364);
      let total = 0;
      let activeDays = 0;
      let peak = 0;
      slice.forEach(c => {
        const n = Number(c.count) || 0;
        total += n;
        if (n > 0) activeDays += 1;
        if (n > peak) peak = n;
      });

      if (totalEl) totalEl.textContent = total.toLocaleString('id-ID');
      if (streakEl) streakEl.textContent = String(activeDays);
      if (peakEl) peakEl.textContent = String(peak);

      if (monthsEl) {
        const labels = [];
        let lastM = -1;
        for (let w = 0; w < 52; w++) {
          const item = slice[w * 7];
          const m = item ? Number(item.date.split('-')[1]) - 1 : -1;
          if (m >= 0 && m !== lastM) {
            labels.push(`<span>${MONTHS_ID[m]}</span>`);
            lastM = m;
          } else {
            labels.push('<span></span>');
          }
        }
        monthsEl.innerHTML = labels.join('');
      }

      heatmapEl.innerHTML = slice.map(c => {
        const lvl = Math.max(0, Math.min(4, Number(c.level) || 0));
        const label = c.count > 0 ? `${c.count} kontribusi · ${fmtDateId(c.date)}` : `Tidak ada kontribusi · ${fmtDateId(c.date)}`;
        return `<button type="button" class="gh-cell" data-lvl="${lvl}" data-label="${esc(label)}" aria-label="${esc(label)}"></button>`;
      }).join('');

      const showTip = e => {
        const cell = e.target.closest('.gh-cell');
        if (cell && readoutEl) readoutEl.textContent = cell.dataset.label;
      };
      heatmapEl.onmouseover = showTip;
      heatmapEl.onfocusin = showTip;
      heatmapEl.onclick = showTip;
    };

    const renderFeed = events => {
      if (!feedEl) return;
      const filtered = events.filter(ev => activeFilter === 'all' || ev.kind === activeFilter).slice(0, 8);
      if (!filtered.length) {
        feedEl.innerHTML = '<div class="gh-event-item" style="grid-column:1/-1;cursor:default;"><div class="gh-ev-body"><p class="gh-ev-msg">Belum ada aktivitas publik pada filter ini.</p></div></div>';
        return;
      }
      feedEl.innerHTML = filtered.map((ev, i) => `
        <button type="button" class="gh-event-item" data-gh-ev="${i}">
          <span class="gh-ev-ico" aria-hidden="true">${EVENT_ICONS[ev.kind] || EVENT_ICONS.push}</span>
          <div class="gh-ev-body">
            <div class="gh-ev-top">
              <span class="gh-ev-repo">${esc(ev.repo)}</span>
              <span class="gh-ev-time">${esc(ev.time)}</span>
            </div>
            <p class="gh-ev-msg">${esc(ev.msg)}</p>
            <div class="gh-ev-tags">
              <span class="gh-ev-badge acc">${ev.kind === 'push' ? `${ev.count || 1} commit` : 'Repo / Rilis'}</span>
              ${ev.branch ? `<span class="gh-ev-badge">${esc(ev.branch)}</span>` : ''}
            </div>
          </div>
        </button>`).join('');

      $$('.gh-event-item[data-gh-ev]', feedEl).forEach(card => {
        card.addEventListener('click', () => {
          const ev = filtered[Number(card.dataset.ghEv)];
          if (!ev) return;
          jelly(card, 0.04, 0.45);
          playSynthTone(620, 'sine', 0.12, 820);
          const matched = GITHUB_REPOS.find(r => r.name.toLowerCase() === ev.repo.toLowerCase());
          if (matched) openRepoModal(matched);
          else if (ev.url) window.open(ev.url, '_blank', 'noopener,noreferrer');
        });
      });
    };

    const parseGitHubEvents = raw => {
      if (!Array.isArray(raw)) return [];
      const out = [];
      for (const e of raw) {
        const repoName = (e.repo?.name || '').replace(/^[^/]+\//, '');
        if (!repoName) continue;
        const url = `https://github.com/${e.repo?.name || `${GH_USER}/${repoName}`}`;
        const ts = Date.parse(e.created_at || '') || 0;
        const time = fmtRelativeId(e.created_at);
        if (e.type === 'PushEvent') {
          const commits = e.payload?.commits || [];
          const count = e.payload?.size || commits.length || 1;
          const shaShort = e.payload?.head ? String(e.payload.head).slice(0, 7) : '';
          const firstMsg = commits[0]?.message?.split('\n')[0] || `Push ${count} commit ke ${repoName}${shaShort ? ` (${shaShort})` : ''}`;
          const branch = (e.payload?.ref || '').replace('refs/heads/', '') || 'main';
          out.push({ kind: 'push', repo: repoName, branch, count, msg: firstMsg, time, ts, url });
        } else if (e.type === 'CreateEvent') {
          const refType = e.payload?.ref_type || 'repository';
          const ref = e.payload?.ref || 'main';
          out.push({ kind: 'repo', repo: repoName, branch: ref, count: 1, msg: `Membuat ${refType} baru (${ref}) di ${repoName}`, time, ts, url });
        } else if (e.type === 'ReleaseEvent') {
          const tag = e.payload?.release?.tag_name || 'release';
          out.push({ kind: 'repo', repo: repoName, branch: tag, count: 1, msg: `Merilis versi ${tag} untuk ${repoName}`, time, ts, url });
        } else if (e.type === 'PullRequestEvent') {
          const title = e.payload?.pull_request?.title || `Pull Request pada ${repoName}`;
          out.push({ kind: 'repo', repo: repoName, branch: 'PR', count: 1, msg: `${e.payload?.action || 'update'} PR: ${title}`, time, ts, url });
        } else if (e.type === 'WatchEvent') {
          out.push({ kind: 'repo', repo: repoName, branch: '★', count: 1, msg: `Menandai bintang pada repositori ${repoName}`, time, ts, url });
        }
        if (out.length >= 12) break;
      }
      return out;
    };

    const mergeTodayIntoContribs = (contribs, liveEvents) => {
      if (!Array.isArray(contribs) || !contribs.length || !Array.isArray(liveEvents) || !liveEvents.length) return contribs;
      const todayIso = toLocalIso(new Date());
      let todayCommits = 0;
      liveEvents.forEach(ev => {
        if (ev.ts && toLocalIso(new Date(ev.ts)) === todayIso) {
          todayCommits += Math.max(1, Number(ev.count) || 1);
        }
      });
      if (todayCommits <= 0) return contribs;
      const copy = contribs.map(c => ({ ...c }));
      const idx = copy.findIndex(c => c.date === todayIso);
      if (idx !== -1 && (Number(copy[idx].count) || 0) < todayCommits) {
        copy[idx].count = todayCommits;
        copy[idx].level = todayCommits >= 6 ? 4 : todayCommits >= 4 ? 3 : todayCommits >= 2 ? 2 : 1;
      }
      return copy;
    };

    const applyState = ({ contribs, events, reposCount, contribsLive, eventsLive, sourceLabel, syncedAt }) => {
      if (contribs && contribs.length) renderHeatmap(contribs);
      currentEvents = events && events.length ? events : FALLBACK_EVENTS;
      renderFeed(currentEvents);
      if (reposCount && reposStatEl) reposStatEl.textContent = String(reposCount);
      const anyLive = Boolean(contribsLive || eventsLive);
      statusPill?.classList.toggle('is-live', anyLive);
      if (statusText) {
        if (contribsLive && eventsLive) statusText.textContent = sourceLabel || 'Live · GitHub API';
        else if (eventsLive) statusText.textContent = sourceLabel || 'Commit Live · GitHub';
        else if (contribsLive) statusText.textContent = 'Heatmap Live · Feed Snapshot';
        else statusText.textContent = 'Snapshot · @Zi-exa';
      }
      if (feedSubEl) {
        if (eventsLive) {
          const hhmm = syncedAt ? `${pad2(new Date(syncedAt).getHours())}:${pad2(new Date(syncedAt).getMinutes())}` : '';
          const src = sourceLabel === 'Live · Actions Sync' ? 'GitHub Actions (@Zi-exa)' : 'GitHub publik @Zi-exa';
          feedSubEl.textContent = `Live dari ${src}${hhmm ? ` · Diperbarui ${hhmm}` : ''} · Klik kartu untuk detail`;
        } else {
          feedSubEl.textContent = 'Snapshot lokal (API GitHub dibatasi/offline — klik ↺ untuk coba lagi)';
        }
      }
    };

    // Instant pre-seeded render (zero blank state)
    applyState({ contribs: buildFallbackContribs(), events: FALLBACK_EVENTS, reposCount: 12, contribsLive: false, eventsLive: false });

    const fetchWithTimeout = (url, ms = 5500, noCache = false) => {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), ms);
      const opts = { signal: ctrl.signal, headers: { Accept: 'application/json' } };
      if (noCache) opts.cache = 'no-store';
      return fetch(url, opts)
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
        .finally(() => clearTimeout(t));
    };

    const syncLive = async (force = false) => {
      if (!force) {
        try {
          const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
          if (cached && Date.now() - cached.ts < CACHE_TTL) {
            applyState(cached);
            return Boolean(cached.contribsLive || cached.eventsLive);
          }
        } catch (_) {}
      }

      const bust = force ? `&_t=${Date.now()}` : '';
      const localBust = force ? `?_t=${Date.now()}` : '';
      const [localSync, contribRes, eventsRes, reposRes] = await Promise.all([
        fetchWithTimeout(`./activity.json${localBust}`, 3500, true),
        fetchWithTimeout(`https://github-contributions-api.jogruber.de/v4/${GH_USER}?y=last${bust}`, 5500, force),
        fetchWithTimeout(`https://api.github.com/users/${GH_USER}/events/public?per_page=20${bust}`, 5500, force),
        fetchWithTimeout(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=8&type=owner${bust}`, 5500, force)
      ]);

      if (force) repoCommitsCache.clear();
      if (localSync && typeof localSync === 'object') {
        if (localSync.repoActivity && typeof localSync.repoActivity === 'object') {
          modalActivityStore.repoActivity = { ...modalActivityStore.repoActivity, ...localSync.repoActivity };
        }
        if (Array.isArray(localSync.events) && localSync.events.length) {
          modalActivityStore.events = localSync.events;
        }
        modalActivityStore.loaded = true;
      }

      const localContribs = Array.isArray(localSync?.contribs) && localSync.contribs.length ? localSync.contribs : null;
      const localEvents = Array.isArray(localSync?.events) && localSync.events.length
        ? localSync.events.map(ev => ({
            ...ev,
            time: ev.iso ? fmtRelativeId(ev.iso) : (ev.time || ''),
            ts: ev.iso ? (Date.parse(ev.iso) || 0) : (ev.ts || 0)
          }))
        : [];

      const rawContribs = (Array.isArray(contribRes?.contributions) && contribRes.contributions.length ? contribRes.contributions : null) || localContribs;
      let liveEvents = parseGitHubEvents(eventsRes);
      let fromDirectApi = liveEvents.length > 0;

      // Instant fresh-commit check via most recently pushed public repo (catches commits within seconds of git push!)
      if (Array.isArray(reposRes) && reposRes.length) {
        const topRepo = reposRes[0];
        const topPushTs = Date.parse(topRepo?.pushed_at || '') || 0;
        const newestEventTs = liveEvents[0]?.ts || 0;
        if (topRepo?.name && (liveEvents.length === 0 || topPushTs > newestEventTs + 15000)) {
          const commitsRes = await fetchWithTimeout(
            `https://api.github.com/repos/${GH_USER}/${encodeURIComponent(topRepo.name)}/commits?per_page=4${bust}`,
            4500,
            force
          );
          if (Array.isArray(commitsRes) && commitsRes.length) {
            fromDirectApi = true;
            const freshCommits = commitsRes.map(cm => {
              const cIso = cm.commit?.author?.date || cm.commit?.committer?.date || topRepo.pushed_at;
              const msg = (cm.commit?.message || '').split('\n')[0] || `Commit terbaru di ${topRepo.name}`;
              return {
                kind: 'push',
                repo: topRepo.name,
                branch: topRepo.default_branch || 'main',
                count: 1,
                msg,
                time: fmtRelativeId(cIso),
                ts: Date.parse(cIso || '') || topPushTs,
                url: cm.html_url || topRepo.html_url
              };
            });
            const seenMsgs = new Set(freshCommits.map(x => `${x.repo}:${x.msg}`));
            liveEvents = [...freshCommits, ...liveEvents.filter(x => !seenMsgs.has(`${x.repo}:${x.msg}`) && !/^Push \d+ commit ke /.test(x.msg || ''))].slice(0, 12);
          } else if (liveEvents.length === 0) {
            fromDirectApi = true;
            liveEvents = reposRes.slice(0, 8).map(rp => ({
              kind: 'push',
              repo: rp.name,
              branch: rp.default_branch || 'main',
              count: 1,
              msg: rp.description || `Pembaruan terbaru pada ${rp.name}`,
              time: fmtRelativeId(rp.pushed_at),
              ts: Date.parse(rp.pushed_at || '') || 0,
              url: rp.html_url
            }));
          }
        }
      }

      // Merge direct API commits with Actions-synced activity.json (deduped & sorted newest first)
      if (localEvents.length) {
        const mergedPool = [...liveEvents, ...localEvents].sort((a, b) => (b.ts || 0) - (a.ts || 0));
        const seen = new Set();
        const deduped = [];
        for (const ev of mergedPool) {
          const k = `${ev.repo}:${ev.msg}`;
          if (seen.has(k)) continue;
          seen.add(k);
          deduped.push(ev);
          if (deduped.length >= 12) break;
        }
        liveEvents = deduped;
      }

      const liveRepos = (Array.isArray(reposRes) && reposRes.length ? Math.max(reposRes.length, 12) : null) || localSync?.reposCount || null;
      const contribsLive = Boolean(rawContribs);
      const eventsLive = liveEvents.length > 0;
      const baseContribs = localContribs && (!contribRes?.contributions || localContribs.reduce((s, c) => s + (c.count || 0), 0) >= contribRes.contributions.reduce((s, c) => s + (c.count || 0), 0))
        ? localContribs
        : (rawContribs || buildFallbackContribs());
      const mergedContribs = mergeTodayIntoContribs(baseContribs, liveEvents);
      const sourceLabel = fromDirectApi ? 'Live · GitHub API' : (localEvents.length || localContribs ? 'Live · Actions Sync' : 'Live · GitHub API');

      if (contribsLive || eventsLive) {
        const nowTs = fromDirectApi ? Date.now() : (Date.parse(localSync?.generatedAt || '') || Date.now());
        const nextState = {
          contribs: mergedContribs,
          events: eventsLive ? liveEvents : FALLBACK_EVENTS,
          reposCount: liveRepos || 12,
          contribsLive,
          eventsLive,
          sourceLabel,
          syncedAt: nowTs
        };
        applyState(nextState);
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...nextState, ts: Date.now() })); } catch (_) {}
      }
      return Boolean(contribsLive || eventsLive);
    };

    filterBtns.forEach(b => {
      b.addEventListener('click', () => {
        activeFilter = b.dataset.ghFilter || 'all';
        filterBtns.forEach(x => {
          const on = x === b;
          x.classList.toggle('active', on);
          x.setAttribute('aria-selected', String(on));
        });
        renderFeed(currentEvents);
        jelly(b, 0.05, 0.45);
        playSynthTone(620, 'sine', 0.1);
      });
    });

    refreshBtn?.addEventListener('click', async () => {
      refreshBtn.classList.remove('spin');
      void refreshBtn.offsetWidth;
      refreshBtn.classList.add('spin');
      setTimeout(() => refreshBtn.classList.remove('spin'), 460);
      playSynthTone(580, 'triangle', 0.12, 780);
      const ok = await syncLive(true);
      showToast(ok ? 'Aktivitas GitHub diperbarui' : 'API GitHub tidak terjangkau · Snapshot lokal');
    });

    syncLive(false);
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderEco();
    renderGitHubRepos();
    initGitHubActivity();
    hydrateStaticBadges();
    initProjectsDropdown();
    initNavPill();
    initHeroCycle();
    initHeroWidgets();
    initProjectModal();
    initProjectFilters();
    initSystemSimulator();
    initSoundboard();
    initThemeAndPalettes();
    initContactAndTerminal();
    initFastfetchProfile();
    initScrollChoreography();
    initTactilePolish();
    initWindowControls();
  });
})();
