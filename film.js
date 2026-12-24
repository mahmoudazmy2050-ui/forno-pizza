/* =========================================================
   FORNO — محرك الفيلم: فيديو حقيقي بيتقدّم بالسكرول (سكرَب)
   صفر مكتبات. بيتعكس لما ترجع لفوق. بيحترم تقليل الحركة.
   ========================================================= */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var heroSection = document.getElementById('top');
  var film = document.getElementById('heroFilm');
  var stage = document.getElementById('filmStage');
  var video = document.getElementById('filmVideo');
  if (!heroSection || !film || !stage) return;

  var capEl = document.getElementById('filmCap');
  var capB = document.getElementById('filmCapT');
  var capS = document.getElementById('filmCapS');
  var numEl = document.getElementById('filmNum');
  var tcEl = document.getElementById('filmTC');
  var barEl = document.getElementById('filmBar');
  var endEl = document.getElementById('filmEnd');
  var heroContent = heroSection.querySelector('.hero__content');
  var scrollCue = heroSection.querySelector('.hero__scroll');

  /* المشاهد الثمانية في الفيديو (ثواني البداية) — كل مشهد لقطة حقيقية */
  var beats = [
    { t: 'العجين', s: 'عجين بيتلم على الرخام، دقيق وملح وخميرة', at: 0 },
    { t: 'الفرد', s: 'وبيتفرد بالإيد من غير نشابة', at: 2.0 },
    { t: 'الصوص', s: 'طماطم مطحونة وبتتفرش على العجين', at: 4.0 },
    { t: 'الموتزاريلا', s: 'جبنة بتترش فوق الصوص', at: 6.0 },
    { t: 'الإضافات', s: 'وبيبروني بيتحط واحدة واحدة', at: 8.0 },
    { t: 'النار', s: 'وبتدخل فرن الحطب', at: 10.0 },
    { t: 'طلوعها', s: 'بتطلع سخنة، متقسمة وجاهزة', at: 12.4 },
    { t: 'قبل ما تبرد', s: 'وبتتقطع وهي لسه بتطلع بخار', at: 14.4 }
  ];

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var arDigits = '٠١٢٣٤٥٦٧٨٩';
  function toAr(n) { return String(n).replace(/\d/g, function (d) { return arDigits[+d]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* اختيار نسخة الفيديو حسب المقاس: نسخة رأسية خفيفة للموبايل */
  var mqMobile = window.matchMedia('(max-width: 600px)');
  function filmSrc() { return mqMobile.matches ? 'film-t.mp4' : 'film-d.mp4'; }
  function filmPoster() { return mqMobile.matches ? 'film-poster-m.webp' : 'film-poster.webp'; }
  if (video) {
    if (video.getAttribute('src') !== filmSrc()) {
      video.setAttribute('src', filmSrc());
      try { video.load(); } catch (e) {}
    }
    mqMobile.addEventListener && mqMobile.addEventListener('change', function () {
      video.setAttribute('src', filmSrc());
      ready = false;
      lastSeek = -99;
      try { video.load(); } catch (e) {}
    });
  }

  var duration = 16.6;   // بيتحدّث من الميتاداتا
  var ready = false;
  if (video && video.readyState >= 1) {
    ready = true;
    if (video.duration && isFinite(video.duration)) duration = video.duration;
  }
  if (video) {
    video.addEventListener('loadedmetadata', function () {
      if (video.duration && isFinite(video.duration)) duration = video.duration;
      ready = true;
      try { video.pause(); } catch (e) {}
    });
    video.addEventListener('seeked', function () {
      if (video.readyState >= 2 && stage) stage.classList.add('is-live');
    });
    video.addEventListener('error', function () {
      ready = false;
      if (stage) stage.classList.remove('is-live');
      // لو الفيديو مش قادر يشتغل: صورة ثابتة بحركة بطيئة بدل شاشة سودة
      if (film) film.classList.add('is-fallback');
    });
    video.addEventListener('loadeddata', function () {
      if (film) film.classList.remove('is-fallback');
      lastSeek = -99;
      try { render(cur); } catch (e) {}
    });
    // iOS: لازم تفاعل مرة واحدة قبل السيك
    var unlock = function () {
      if (!video) return;
      var p = video.play();
      if (p && p.then) p.then(function () { video.pause(); }).catch(function () {});
      else { try { video.pause(); } catch (e) {} }
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('click', unlock);
    };
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('click', unlock);
  }

  var target = 0, cur = 0, running = false, lastIdx = -1, lastT = 0, lastSeek = -99;

  function measure() {
    var top = heroSection.offsetTop;
    var total = heroSection.offsetHeight - window.innerHeight;
    var p = total > 0 ? (window.pageYOffset - top) / total : 0;
    target = clamp(p, 0, 1);
    kick();
  }

  function seek(t) {
    if (!video || !ready) return;
    if (Math.abs(t - lastSeek) < 0.02) return;
    lastSeek = t;
    try { video.currentTime = t; } catch (e) {}
  }

  /* الموبايل: الفيلم يبدأ بالبيتزا الجاهزة (كولد أوبن) وبعدين يرجع للعجين */
  var COLD = 0.12;
  function timeFor(p) {
    p = clamp(p, 0, 1);
    if (!mqMobile.matches) return p * (duration - 0.05);
    var tail = 2.2;
    var makeEnd = duration - tail;
    if (p < COLD) return makeEnd + (p / COLD) * tail;
    return ((p - COLD) / (1 - COLD)) * makeEnd;
  }

  function render(p) {
    // الفيديو
    var tsec = timeFor(p);
    seek(clamp(tsec, 0, duration - 0.05));
    var idx = 0;
    for (var i = 0; i < beats.length; i++) if (tsec >= beats[i].at - 0.01) idx = i;
    if (idx !== lastIdx) {
      lastIdx = idx;
      var b = beats[idx];
      if (capB) capB.textContent = b.t;
      if (capS) capS.textContent = b.s;
      if (numEl) numEl.textContent = toAr(idx + 1);
      if (capEl) { capEl.classList.remove('is-in'); void capEl.offsetWidth; capEl.classList.add('is-in'); }
    }

    if (tcEl) tcEl.textContent = '00:' + pad(Math.round(tsec));
    if (barEl) barEl.style.width = (p * 100).toFixed(2) + '%';

    // نص الهيرو يختفي بعد أول مشهدين
    var hf = 1 - smooth(0.10, 0.30, p);
    if (heroContent) {
      heroContent.style.opacity = hf.toFixed(3);
      heroContent.style.transform = 'translateY(' + ((1 - hf) * -34).toFixed(1) + 'px)';
      heroContent.style.pointerEvents = hf > 0.5 ? 'auto' : 'none';
    }
    if (scrollCue) scrollCue.style.opacity = hf.toFixed(3);
    if (capEl) capEl.style.opacity = (p > .86 ? 0 : (1 - hf)).toFixed(3);
    if (endEl) endEl.classList.toggle('is-on', p > 0.86);
  }

  function loop(now) {
    now = now || 0;
    var dt = lastT ? Math.min(120, now - lastT) : 16;
    lastT = now;
    var diff = target - cur;
    var k = 1 - Math.exp(-dt / 70);
    cur += diff * k;
    if (Math.abs(diff) < 0.0006) cur = target;
    render(cur);
    if (cur !== target) { requestAnimationFrame(loop); }
    else { running = false; lastT = 0; }
  }
  function kick() { if (!running) { running = true; lastT = 0; requestAnimationFrame(loop); } }

  if (reduce) {
    if (capEl) capEl.style.opacity = '0';
    if (video) { try { video.currentTime = 0.1; } catch (e) {} }
  } else if (mqMobile.matches) {
    /* الموبايل: الفيلم بيلعب لوحده في لوب من أول ما الصفحة تفتح — مفيش سكرول سكراب */
    if (capEl) capEl.style.opacity = '1';
    if (heroContent) { heroContent.style.opacity = '1'; heroContent.style.transform = 'none'; }
    if (scrollCue) scrollCue.style.opacity = '1';
    var startPlay = function () {
      if (!video) return;
      video.muted = true;
      video.loop = true;
      video.autoplay = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () {});
    };
    startPlay();
    video.addEventListener('loadeddata', startPlay);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) startPlay(); });
    window.addEventListener('touchstart', startPlay, { passive: true });
    var hud = function () {
      if (video && !video.paused) {
        var t = video.currentTime || 0;
        var pp = clamp(t / duration, 0, 1);
        var ii = 0;
        for (var k = 0; k < beats.length; k++) if (t >= beats[k].at - 0.01) ii = k;
        if (ii !== lastIdx) {
          lastIdx = ii;
          var bb = beats[ii];
          if (capB) capB.textContent = bb.t;
          if (capS) capS.textContent = bb.s;
          if (numEl) numEl.textContent = toAr(ii + 1);
          if (capEl) { capEl.classList.remove('is-in'); void capEl.offsetWidth; capEl.classList.add('is-in'); }
        }
        if (tcEl) tcEl.textContent = '00:' + pad(Math.round(t));
        if (barEl) barEl.style.width = (pp * 100).toFixed(2) + '%';
      }
      requestAnimationFrame(hud);
    };
    requestAnimationFrame(hud);
  } else {
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', function () { measure(); kick(); });
    measure();
    render(0);
  }

  /* -------------------------------------------------------
     سكشن «من العجين للفرن» — طبقات صور حقيقية بتتبني
     ------------------------------------------------------- */
  var stack = document.getElementById('mkStack');
  if (stack) {
    var bgLayers = stack.querySelectorAll('[data-bg]');
    var loadBgs = function () {
      Array.prototype.forEach.call(bgLayers, function (l) {
        if (!l.style.backgroundImage) l.style.backgroundImage = "url('" + l.getAttribute('data-bg') + "')";
      });
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) { loadBgs(); io.disconnect(); break; }
        }
      }, { rootMargin: '600px 0px' });
      io.observe(stack);
    } else { loadBgs(); }
  }
  var layers = stack ? {
    dough: stack.querySelector('[data-layer="dough"]'),
    sauce: stack.querySelector('[data-layer="sauce"]'),
    cheese: stack.querySelector('[data-layer="cheese"]'),
    top: stack.querySelector('[data-layer="top"]')
  } : null;

  function build(p) {
    if (!layers) return;
    var q = clamp(p, 0, 1);
    var d = smooth(0.02, 0.26, q);
    layers.dough.style.opacity = (0.55 + 0.45 * d).toFixed(3);
    layers.dough.style.transform = 'scale(' + (0.62 + 0.38 * d).toFixed(4) + ') rotate(' + (-8 + 8 * d).toFixed(2) + 'deg)';

    var s = smooth(0.20, 0.46, q);
    layers.sauce.style.opacity = s.toFixed(3);
    layers.sauce.style.transform = 'scale(' + (0.45 + 0.47 * s).toFixed(4) + ') rotate(' + (6 - 6 * s).toFixed(2) + 'deg)';

    if (layers.cheese) { layers.cheese.style.opacity = '0'; }

    var t = smooth(0.56, 0.74, q);
    layers.top.style.opacity = t.toFixed(3);
    layers.top.style.transform = 'scale(' + (1.00 - 0.06 * t).toFixed(4) + ') rotate(' + ((1 - t) * 4).toFixed(2) + 'deg)';

    stack.style.filter = 'brightness(' + (0.82 + 0.18 * smooth(0.55, 0.95, q)).toFixed(3) + ') saturate(' + (1 + 0.12 * q).toFixed(3) + ')';
    stack.style.setProperty('--heat', smooth(0.5, 0.95, q).toFixed(3));
  }

  /* سكشن «من العجين للفرن»: تقدّم مستقل عن app.js */
  var buildSec = document.getElementById('build');
  function buildMeasure() {
    if (!buildSec) return;
    var top = buildSec.offsetTop;
    var total = buildSec.offsetHeight - window.innerHeight;
    var p = total > 0 ? (window.pageYOffset - top) / total : 0;
    build(clamp(p, 0, 1));
  }
  if (buildSec && !reduce) {
    window.addEventListener('scroll', buildMeasure, { passive: true });
    window.addEventListener('resize', buildMeasure);
    setTimeout(buildMeasure, 400);
    setTimeout(buildMeasure, 1500);
  }

  window.__FILM = { get ready() { return ready; }, get dur() { return duration; }, get cur() { return cur; }, get target() { return target; }, get lastSeek() { return lastSeek; } };
  window.FORNO_FILM = { build: build, hero: render };
  build(0);
})();
