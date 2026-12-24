/* =========================================================
   app.js — حركة الصفحة، السكرول، المنيو، وماكينة البيتزا
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.prototype.slice.call((c || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = /(?:\?|&)flat=1/.test(location.search);
  const isTouch = window.matchMedia('(hover:none)').matches;
  const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  const toAr = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);
  const lerp = (a, b, t) => a + (b - a) * t;

  document.documentElement.classList.toggle('is-flat', flat);

  /* =========================================================
     1) سكرول ناعم
     ========================================================= */
  let lenis = null;
  function initScroll() {
    if (reduce || !window.Lenis) return;
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6
    });
    lenis.on('scroll', () => {
      if (window.ScrollTrigger) ScrollTrigger.update();
      onScrollFrame();
    });
    if (window.gsap) {
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* =========================================================
     2) شريط التقدم + الهيدر
     ========================================================= */
  const nav = $('#nav');
  const barFill = $('#scrollbarFill');
  let lastY = 0;

  function onScrollFrame() {
    const y = window.scrollY || document.documentElement.scrollTop;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (barFill) barFill.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    if (nav) {
      nav.classList.toggle('is-stuck', y > 40);
      if (y > 220 && y > lastY + 4) nav.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 220) nav.classList.remove('is-hidden');
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScrollFrame, { passive: true });

  /* =========================================================
     3) درج الموبايل
     ========================================================= */
  const burger = $('#burger'), drawer = $('#drawer');
  if (burger && drawer) {
    const toggle = (open) => {
      burger.setAttribute('aria-expanded', String(open));
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('is-locked', open);
      if (lenis) open ? lenis.stop() : lenis.start();
    };
    burger.addEventListener('click', () => toggle(drawer.classList.contains('is-open') === false));
    $$('a', drawer).forEach((a) => a.addEventListener('click', () => toggle(false)));
  }

  /* =========================================================
     4) المؤشر المخصص + الأزرار المغناطيسية
     ========================================================= */
  function initCursor() {
    if (isTouch) return;
    const cur = $('#cursor');
    if (!cur) return;
    document.body.classList.add('has-cursor');
    let x = window.innerWidth / 2, y = window.innerHeight / 2, tx = x, ty = y;
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      cur.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
    }, { passive: true });
    $$('[data-cursor="link"]').forEach((el) => {
      el.addEventListener('mouseenter', () => cur.classList.add('is-link'));
      el.addEventListener('mouseleave', () => cur.classList.remove('is-link'));
    });
    (function raf() {
      x = lerp(x, tx, .18); y = lerp(y, ty, .18);
      const ring = cur.querySelector('.cursor__ring');
      if (ring) ring.style.transform = 'translate(' + (x - tx) + 'px,' + (y - ty) + 'px) translate(-50%,-50%)';
      requestAnimationFrame(raf);
    })();
  }

  function initMagnetic() {
    if (isTouch || reduce) return;
    $$('.btn, .book__btn').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const mx = e.clientX - r.left - r.width / 2;
        const my = e.clientY - r.top - r.height / 2;
        gsap.to(el, { x: mx * .18, y: my * .28, duration: .5, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.5)' });
      });
    });
  }

  /* =========================================================
     5) شاشة التحميل + دخول الهيرو
     ========================================================= */
  function initLoader() {
    const loader = $('#loader');
    const countEl = $('#loadCount');
    const bar = $('.loader__bar i');
    const curtain = $('.loader__curtain');

    const finish = () => {
      if (loader) {
        loader.style.display = 'none';
        loader.setAttribute('aria-hidden', 'true');
      }
      document.body.classList.remove('is-locked');
      heroIntro();
    };

    if (flat || reduce || !window.gsap) {
      if (loader) loader.style.display = 'none';
      document.body.classList.remove('is-locked');
      heroIntro();
      return;
    }

    document.body.classList.add('is-locked');
    const state = { v: 0 };
    const small = window.matchMedia('(max-width:820px)').matches;
    const tl = gsap.timeline({ onComplete: finish });
    tl.to(state, {
      v: 100, duration: small ? .8 : 1.2, ease: 'power2.inOut',
      onUpdate: () => {
        if (countEl) countEl.textContent = Math.round(state.v);
        if (bar) bar.style.width = state.v + '%';
      }
    })
      .to('.loader__word', { y: -18, opacity: 0, duration: .45, ease: 'power2.in' }, '-=.15')
      .to('.loader__sub, .loader__bar, .loader__count', { opacity: 0, duration: .3 }, '<')
      .to(curtain, { yPercent: -100, duration: small ? .8 : 1, ease: 'expo.inOut' }, '-=.1')
      .set(loader, { display: 'none' });
  }

  function heroIntro() {
    if (!window.gsap) return;
    const words = $$('[data-hero-word]');
    const fades = $$('[data-hero-fade]');
    if (flat || reduce) {
      gsap.set(words, { y: 0, opacity: 1 });
      gsap.set(fades, { opacity: 1, y: 0 });
      return;
    }
    const tl = gsap.timeline({ delay: .15 });
    tl.fromTo(words, { yPercent: 118 }, { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: .1 })
      .fromTo(fades, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out', stagger: .09 }, '-=.85')
      .fromTo('.hero__strip-item', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .08, ease: 'power2.out' }, '-=.6')
      .fromTo('.hero__scroll', { opacity: 0 }, { opacity: 1, duration: .6 }, '-=.4');
  }

  /* =========================================================
     6) تقسيم العناوين + الظهور مع السكرول
     ========================================================= */
  function splitHeadings() {
    $$('[data-split]').forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map((w) => '<span class="w"><span class="wi">' + w + '</span></span>').join(' ');
    });
  }

  function initReveals() {
    if (!window.gsap || !window.ScrollTrigger) {
      $$('[data-reveal]').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
      return;
    }
    if (flat || reduce) {
      gsap.set('[data-reveal]', { opacity: 1, y: 0 });
      gsap.set('.w .wi', { yPercent: 0 });
      return;
    }
    // عناوين الكلمات
    $$('[data-split]').forEach((h) => {
      gsap.fromTo($$('.wi', h), { yPercent: 112 }, {
        yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .045,
        scrollTrigger: { trigger: h, start: 'top 85%' }
      });
    });
    // باقي العناصر
    $$('[data-reveal]').forEach((el) => {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
  }

  /* =========================================================
     7) أرقام بتعد
     ========================================================= */
  function initCounters() {
    const nums = $$('[data-count]');
    if (!nums.length) return;
    nums.forEach((el) => {
      const target = parseInt(el.getAttribute('data-count'), 10);
      if (flat || reduce || !window.gsap) { el.textContent = toAr(target); return; }
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target, duration: 1.6, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 90%' },
        onUpdate: () => { el.textContent = toAr(Math.round(obj.v)); }
      });
    });
  }

  /* =========================================================
     8) بارالاكس الصور
     ========================================================= */
  function initParallax() {
    if (flat || reduce || !window.gsap || !window.ScrollTrigger) return;
    $$('[data-parallax]').forEach((el) => {
      const amount = parseFloat(el.getAttribute('data-parallax')) || .1;
      gsap.fromTo(el, { yPercent: -amount * 60 }, {
        yPercent: amount * 60, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  /* =========================================================
     9) سيكشن الفرن (مثبّت)
     ========================================================= */
  function initBuildSection() {
    const section = $('.build');
    const pin = $('.build__pin');
    if (!section || !pin) return;
    const steps = $$('.build__step');
    // على الموبايل السكشن تدفق عادي: مفيش تثبيت ولا سكرول طويل
    if (window.matchMedia('(max-width:820px)').matches) {
      steps.forEach((s) => s.classList.add('is-active'));
      return;
    }
    const dots = $$('.build__rail-dot');
    const railFill = $('.build__rail-fill');
    const tempEl = $('#tempVal');
    let build = null;
    try { build = window.FORNO3D ? FORNO3D.initBuild() : null; } catch (e) { console.warn('build canvas', e); }

    const photo = $('#buildPhoto');
    function placePhoto() {
      if (!photo) return;
      const W = pin.clientWidth, H = pin.clientHeight;
      const s = Math.min(W, H), r = s * 0.27;
      const cx = W * 0.30, cy = H * 0.52;
      photo.style.width = photo.style.height = (r * 2) + 'px';
      photo.style.left = (cx - r) + 'px';
      photo.style.top = (cy - r) + 'px';
    }
    placePhoto();
    window.addEventListener('resize', placePhoto);

    let current = -1;
    function apply(p) {
      if (photo) {
        const f = Math.max(0, Math.min(1, (p - .80) / .18));
        photo.style.opacity = f * .97;
        photo.style.transform = 'rotate(' + (p * 20) + 'deg) scale(' + (0.94 + f * 0.06) + ')';
      }
      if (build) build.setProgress(p);
      if (window.FORNO_FILM) window.FORNO_FILM.build(p);
      if (railFill) railFill.style.width = (p * 100) + '%';
      const idx = Math.min(steps.length - 1, Math.floor(p * steps.length + .0001));
      if (idx !== current) {
        current = idx;
        steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
        dots.forEach((d, i) => d.classList.toggle('is-on', i <= idx));
      }
      if (tempEl) {
        // الحرارة بتطلع مع مراحل الفرن
        const heat = Math.max(0, Math.min(1, (p - .5) / .34));
        tempEl.textContent = toAr(Math.round(heat * 450));
      }
    }
    apply(0);

    if (flat) { apply(.94); return; }
    if (!window.ScrollTrigger) { apply(.9); return; }

    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=320%',
      pin: pin,
      pinSpacing: true,
      anticipatePin: 1,
      scrub: true,
      onUpdate: (self) => apply(self.progress)
    });

    if (flat) apply(.95);
  }

  /* =========================================================
     10) ماكينة البيتزا
     ========================================================= */
  function initMaker() {
    const wrap = $('#toppings');
    const priceEl = $('#makerPrice');
    if (!wrap || !priceEl) return;
    const basePrice = 110;
    let price = basePrice;
    const chosen = {};
    let maker = null;
    try { maker = window.FORNO3D ? FORNO3D.initMaker() : null; } catch (e) { console.warn('maker 3d', e); }

    const render = () => {
      priceEl.textContent = toAr(price);
      const list = $('#sheetList');
      if (list) {
        const rows = Object.keys(chosen).filter((k) => chosen[k]).map((k) => {
          const btn = wrap.querySelector('[data-topping="' + k + '"]');
          const name = btn ? btn.querySelector('span').textContent : k;
          const p = btn ? parseInt(btn.getAttribute('data-price'), 10) : 0;
          return '<li><span>' + name + '</span><span>+' + toAr(p) + '</span></li>';
        });
        list.innerHTML = '<li><span>مارغريتا نابولي</span><span>' + toAr(basePrice) + '</span></li>' + rows.join('') +
          '<li><span><b>الإجمالي التقديري</b></span><span><b>' + toAr(price) + ' ج.م</b></span></li>';
      }
    };

    $$('.chip', wrap).forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-topping');
        const p = parseInt(btn.getAttribute('data-price'), 10);
        const on = !chosen[key];
        chosen[key] = on;
        btn.classList.toggle('is-on', on);
        price += on ? p : -p;
        if (maker) maker.setTopping(key, on);
        render();
        if (window.gsap) gsap.fromTo(priceEl, { scale: 1.12 }, { scale: 1, duration: .45, ease: 'back.out(2)' });
      });
    });
    render();

    const orderBtn = $('#makerOrder');
    if (orderBtn) orderBtn.addEventListener('click', () => openSheet(true));
  }

  /* =========================================================
     11) المنيو — الكتاب
     ========================================================= */
  function initBook() {
    const pages = $$('.page');
    const dotsWrap = $('#bookDots');
    if (!pages.length || !dotsWrap) return;
    let idx = 0;
    const total = pages.length;

    pages.forEach((p, i) => {
      const dot = document.createElement('i');
      if (i === 0) dot.classList.add('is-on');
      dotsWrap.appendChild(dot);
    });
    const dots = $$('i', dotsWrap);

    function goTo(next, dir) {
      next = Math.max(0, Math.min(total - 1, next));
      if (next === idx) return;
      const cur = pages[idx];
      const nxt = pages[next];
      idx = next;
      dots.forEach((d, i) => d.classList.toggle('is-on', i === idx));

      if (reduce || flat || !window.gsap || window.innerWidth < 820) {
        pages.forEach((p, i) => {
          p.classList.toggle('is-current', i === idx);
          p.setAttribute('aria-hidden', String(i !== idx));
        });
        return;
      }

      gsap.set(nxt, { position: 'absolute', inset: 0, opacity: 1, rotateY: 0, zIndex: 1 });
      nxt.classList.add('is-current');
      nxt.setAttribute('aria-hidden', 'false');
      const tl = gsap.timeline({
        onComplete: () => {
          cur.classList.remove('is-current');
          cur.setAttribute('aria-hidden', 'true');
          gsap.set(cur, { clearProps: 'transform,opacity,zIndex,position' });
          gsap.set(nxt, { clearProps: 'transform,opacity,zIndex,position' });
        }
      });
      tl.to(cur, { rotateY: -168, duration: 1, ease: 'power3.inOut', zIndex: 3, boxShadow: '0 60px 90px rgba(0,0,0,.7)' }, 0)
        .to(cur, { opacity: 0, duration: .28, ease: 'power1.in' }, .72)
        .fromTo(nxt, { scale: .97 }, { scale: 1, duration: .9, ease: 'power2.out' }, .1);
    }

    const next = $('#bookNext'), prev = $('#bookPrev');
    if (next) next.addEventListener('click', () => goTo(idx + 1, 1));
    if (prev) prev.addEventListener('click', () => goTo(idx - 1, -1));

    // سحب بالإيد
    const book = $('#book');
    let downX = null;
    if (book) {
      book.addEventListener('pointerdown', (e) => { downX = e.clientX; });
      book.addEventListener('pointerup', (e) => {
        if (downX === null) return;
        const dx = e.clientX - downX;
        downX = null;
        if (Math.abs(dx) > 55) goTo(dx > 0 ? idx + 1 : idx - 1, dx > 0 ? 1 : -1);
      });
      book.addEventListener('pointercancel', () => { downX = null; });
    }

    // أسهم الكيبورد
    document.addEventListener('keydown', (e) => {
      const r = book && book.getBoundingClientRect();
      if (!r || r.top > window.innerHeight * .6 || r.bottom < window.innerHeight * .3) return;
      if (e.key === 'ArrowLeft') goTo(idx + 1, 1);
      if (e.key === 'ArrowRight') goTo(idx - 1, -1);
    });
  }

  /* =========================================================
     12) شيت الطلب
     ========================================================= */
  const sheet = $('#orderSheet');
  function openSheet(fill) {
    if (!sheet) return;
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    if (lenis) lenis.stop();
    const txt = $('#sheetText');
    if (txt && fill) txt.textContent = 'دي فاتورة تقديرية للبيتزا اللي عملتها في النموذج. الطلب مش بيتبعت للمطعم — اطلب من صفحة المطعم الرسمية.';
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (lenis) lenis.start();
  }
  $$('[data-open-order]').forEach((b) => b.addEventListener('click', () => openSheet(false)));
  $$('[data-close-order]').forEach((b) => b.addEventListener('click', closeSheet));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  /* =========================================================
     13) حالة الفرع دلوقتي + اليوم
     ========================================================= */
  function initStatus() {
    const el = $('#openStatus');
    const hours = $('#hoursList');
    let cairo;
    try {
      const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false });
      const parts = fmt.formatToParts(new Date());
      const get = (t) => (parts.find((p) => p.type === t) || {}).value;
      cairo = { h: parseInt(get('hour'), 10), m: parseInt(get('minute'), 10), wd: get('weekday') };
    } catch (e) {
      const d = new Date();
      cairo = { h: d.getHours(), m: d.getMinutes(), wd: '' };
    }
    const mins = cairo.h * 60 + cairo.m;
    const open = mins >= 630 || mins < 180; // ١٠:٣٠ → ٣:٠٠
    if (el) {
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-closed', !open);
      const label = el.querySelector('span');
      if (label) {
        label.textContent = open
          ? 'مفتوح دلوقتي · لحد ٣ الفجر'
          : 'مقفول دلوقتي · بيفتح ١٠:٣٠ الصبح';
      }
    }
    if (hours) {
      const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      const today = map[cairo.wd];
      $$('li', hours).forEach((li) => {
        if (parseInt(li.getAttribute('data-day'), 10) === today) li.classList.add('is-today');
      });
    }
  }

  /* =========================================================
     14) روابط السكرول الناعم
     ========================================================= */
  function initAnchors() {
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const navH = nav ? nav.getBoundingClientRect().height : 0;
        const y = target.getBoundingClientRect().top + window.scrollY - (navH > 0 ? navH + 8 : 10);
        if (lenis) lenis.scrollTo(y, { duration: 1.4 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      });
    });
  }

  /* =========================================================
     15) تشغيل
     ========================================================= */
  function boot() {
    const year = $('#year');
    if (year) year.textContent = toAr(new Date().getFullYear());

    splitHeadings();
    initScroll();
    initCursor();
    initMagnetic();
    initAnchors();
    initStatus();
    initCounters();
    initParallax();
    initReveals();
    initBuildSection();
    initMaker();
    initBook();

    if (window.FORNO3D) { try { FORNO3D.initHero(); } catch (e) { console.warn('hero 3d', e); } }

    if (window.ScrollTrigger) {
      ScrollTrigger.config({ ignoreMobileResize: true });
      setTimeout(() => ScrollTrigger.refresh(), 600);
    }
    initLoader();
    onScrollFrame();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
