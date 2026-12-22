/* =========================================================
   pizza3d.js — كل حاجة ليها علاقة بالرسم: هيرو 3D، سيكشن الفرن،
   وماكينة البيتزا. مكتوب بـ Three.js (النسخة UMD) + Canvas 2D.
   ========================================================= */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = () => window.innerWidth < 820;

  /* ---------------------------------------------------------
     تكستشر البيتزا — بنرسمها على كانفس مرة واحدة
     --------------------------------------------------------- */
function pizzaTexture(size, opts) {
    opts = opts || {};
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const cx = size / 2, cy = size / 2, R = size / 2;

    // 1) العجينة — الحرف
    g.fillStyle = '#e2bd84';
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();

    // حرف أفتح شوية
    const rimG = g.createRadialGradient(cx, cy, R * .82, cx, cy, R);
    rimG.addColorStop(0, 'rgba(240,214,168,0)');
    rimG.addColorStop(.6, 'rgba(240,214,168,.9)');
    rimG.addColorStop(1, 'rgba(214,176,120,.95)');
    g.fillStyle = rimG;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();

    // 2) الصوص
    const sr = R * 0.84;
    const sg = g.createRadialGradient(cx - R * .12, cy - R * .14, R * .06, cx, cy, sr);
    sg.addColorStop(0, '#c2451f');
    sg.addColorStop(.6, '#a93217');
    sg.addColorStop(1, '#8a2411');
    g.fillStyle = sg;
    g.beginPath(); g.arc(cx, cy, sr, 0, Math.PI * 2); g.fill();

    // بقع صوص
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * sr * .94;
      const r = R * (0.02 + Math.random() * 0.055);
      g.fillStyle = 'rgba(112,26,12,' + (0.08 + Math.random() * 0.16) + ')';
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, Math.PI * 2); g.fill();
    }

    // 3) الموتزاريلا — بقع صغيرة كتير مش دواير كبيرة
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * sr * .76;
      const r = R * (0.035 + Math.random() * 0.05);
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      const cg = g.createRadialGradient(x - r * .25, y - r * .25, r * .05, x, y, r);
      cg.addColorStop(0, 'rgba(255,251,235,1)');
      cg.addColorStop(.65, 'rgba(247,232,197,.98)');
      cg.addColorStop(1, 'rgba(236,216,172,.65)');
      g.fillStyle = cg;
      g.beginPath(); g.ellipse(x, y, r * (0.8 + Math.random() * .5), r * (0.7 + Math.random() * .5), Math.random() * 3, 0, Math.PI * 2); g.fill();
    }

    // 4) ريحان
    const leaves = opts.leaves == null ? 9 : opts.leaves;
    for (let i = 0; i < leaves; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * sr * .7;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      g.save(); g.translate(x, y); g.rotate(Math.random() * Math.PI);
      g.fillStyle = 'rgba(52,88,40,.95)';
      g.beginPath(); g.ellipse(0, 0, R * 0.058, R * 0.032, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(30,58,24,.6)';
      g.beginPath(); g.ellipse(0, 0, R * 0.045, R * 0.006, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    // 5) بقع الشوي — على الحرف بس
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = sr + Math.random() * (R - sr) * 1.0;
      const r = R * (0.008 + Math.random() * 0.024);
      g.fillStyle = 'rgba(48,28,16,' + (0.3 + Math.random() * 0.5) + ')';
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, Math.PI * 2); g.fill();
    }

    // 6) خيال ناعم يخليها مش مسطحة
    const sh = g.createRadialGradient(cx - R * .2, cy - R * .25, R * .1, cx, cy, R);
    sh.addColorStop(0, 'rgba(255,240,210,.10)');
    sh.addColorStop(.7, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(60,30,10,.16)');
    g.fillStyle = sh;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();

    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }


  /* ---------------------------------------------------------
     تكستشر من صورة حقيقية لبيتزا (top-down) — بنقصها دايرة
     --------------------------------------------------------- */
  const photoCache = {};
  function photoPizzaTexture(url, size) {
    if (photoCache[url]) return photoCache[url];
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    // لون العجين كخلفية لحد ما الصورة تحمل
    g.fillStyle = '#dfb87c'; g.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    photoCache[url] = tex;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      const S = Math.min(img.width, img.height) * 0.84;
      const sx = (img.width - S) / 2;
      const sy = (img.height - S) / 2;
      g.clearRect(0, 0, size, size);
      g.fillStyle = '#d8ac6d'; g.fillRect(0, 0, size, size);
      g.save();
      g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2); g.clip();
      g.drawImage(img, sx, sy, S, S, 0, 0, size, size);
      g.restore();
      // حافة غامقة خفيفة
      const vg = g.createRadialGradient(size / 2, size / 2, size * .40, size / 2, size / 2, size / 2);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(40,20,8,.16)');
      g.fillStyle = vg;
      g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.fill();
      tex.needsUpdate = true;
    };
    img.src = url;
    return tex;
  }

  function buildPizzaMesh(radius, tex) {
    const group = new THREE.Group();
    const crustSide = new THREE.MeshStandardMaterial({ color: 0xc79a60, roughness: .96, metalness: 0 });
    const dough = new THREE.MeshStandardMaterial({ color: 0xcfa468, roughness: .98, metalness: 0 });
    const top = new THREE.MeshStandardMaterial({ map: tex, roughness: .8, metalness: 0 });

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * .99, radius * .045, 96, 1),
      [crustSide, top, dough]
    );
    group.add(body);

    return group;
  }

  /* ---------------------------------------------------------
     تكستشر الإيمبرز (نقطة نور)
     --------------------------------------------------------- */
  function emberTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,220,150,1)');
    gr.addColorStop(.35, 'rgba(255,120,40,.75)');
    gr.addColorStop(1, 'rgba(255,60,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,150,70,.85)');
    gr.addColorStop(.35, 'rgba(255,80,25,.35)');
    gr.addColorStop(1, 'rgba(255,50,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /* ---------------------------------------------------------
     الهيرو
     --------------------------------------------------------- */
  function initHero() {
    const canvas = document.getElementById('heroCanvas');
    if (!canvas || !window.THREE) return;
    const parent = canvas.parentElement;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
      canvas.style.display = 'none';
      parent.classList.add('no-webgl');
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
    const BASE = { x: 0, y: 2.5, z: 5.4 };
    camera.position.set(BASE.x, BASE.y, BASE.z);
    camera.lookAt(0, 0.1, 0);

    // إضاءة
    const amb = new THREE.AmbientLight(0x3a2418, 1.15);
    scene.add(amb);
    const fire = new THREE.PointLight(0xff6a24, 3.4, 16, 2);
    fire.position.set(-2.2, -0.6, 2.2);
    scene.add(fire);
    const rimLight = new THREE.DirectionalLight(0xffd9b0, 1.5);
    rimLight.position.set(3, 4.5, 2.5);
    scene.add(rimLight);
    const back = new THREE.PointLight(0x8f2a0e, 2.4, 14, 2);
    back.position.set(1.8, 1.2, -3);
    scene.add(back);

    // البيتزا
    const pizza = buildPizzaMesh(1.72, photoPizzaTexture('img-n-hero.webp', 1024));
    pizza.rotation.x = 0.12;
    pizza.position.y = -0.15;
    scene.add(pizza);

    // توبينج بسيط فوق السطح (بيبروني)
    const pepMat = new THREE.MeshStandardMaterial({ color: 0xa8281c, roughness: .6 });
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * 1.05;
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(.092, .092, .03, 18), pepMat);
      pep.position.set(Math.cos(a) * d, .085, Math.sin(a) * d);
      pizza.add(pep);
    }

    // هالة النار
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 })
    );
    glow.position.set(0, -1.1, -1.6);
    scene.add(glow);

    // إيمبرز
    const COUNT = isSmall() ? 70 : 150;
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - .5) * 9;
      pos[i * 3 + 1] = Math.random() * 5 - 1.4;
      pos[i * 3 + 2] = (Math.random() - .5) * 4 - .6;
      seed[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const embers = new THREE.Points(geo, new THREE.PointsMaterial({
      size: .11, map: emberTexture(), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: .9, sizeAttenuation: true
    }));
    scene.add(embers);

    // بارالاكس الماوس
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth - .5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - .5) * 2;
    }, { passive: true });

    function resize() {
      const w = parent.clientWidth, h = parent.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // على الموبايل نبعّد الكاميرا شوية
      const small = w < 820;
      BASE.x = small ? 0 : 1.95;
      BASE.y = small ? 2.9 : 2.5;
      BASE.z = small ? 7.4 : 5.4;
      camera.position.set(BASE.x, BASE.y, BASE.z);
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    let running = true;
    const clock = new THREE.Clock();

    function loop() {
      if (!running) return;
      requestAnimationFrame(loop);
      const t = clock.getElapsedTime();

      mouse.x += (mouse.tx - mouse.x) * .05;
      mouse.y += (mouse.ty - mouse.y) * .05;

      pizza.rotation.y = t * 0.12 + mouse.x * .28;
      pizza.rotation.z = mouse.y * .06;
      pizza.position.y = -0.15 + Math.sin(t * .8) * .04;

      // لهب بيرقص
      const flick = .55 + Math.sin(t * 7.3) * .12 + Math.sin(t * 3.1) * .08 + Math.random() * .05;
      fire.intensity = 2.8 + flick * 1.4;
      glow.material.opacity = .42 + flick * .22;
      glow.scale.setScalar(1 + Math.sin(t * 2.2) * .04);

      camera.position.x = BASE.x + mouse.x * .45;
      camera.position.y = BASE.y + mouse.y * .22;
      camera.lookAt(0, 0.05, 0);

      // حركة الإيمبرز
      const arr = geo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        const iy = i * 3 + 1;
        arr[iy] += 0.006 + (i % 5) * 0.0012;
        arr[i * 3] += Math.sin(t * 1.4 + seed[i]) * 0.0022;
        if (arr[iy] > 3.8) {
          arr[iy] = -1.5;
          arr[i * 3] = (Math.random() - .5) * 9;
        }
      }
      geo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    }
    if (!reduce) loop(); else renderer.render(scene, camera);

    // وقف الرسم لما الهيرو يخرج من الشاشة
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting && !running && !reduce) { running = true; loop(); }
          else if (!en.isIntersecting) { running = false; }
        });
      }, { threshold: 0 }).observe(parent);
    }
  }

  /* ---------------------------------------------------------
     سيكشن الفرن — بيتزا بتتبني مع السكرول (Canvas 2D)
     --------------------------------------------------------- */
  function initBuild() {
    const canvas = document.getElementById('buildCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;

    let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    let progress = 0;          // 0 → 1 من السكرول
    let embers = [];

    function size() {
      W = parent.clientWidth; H = parent.clientHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      embers = [];
      const n = isSmall() ? 34 : 70;
      for (let i = 0; i < n; i++) {
        embers.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.8 + .4, v: Math.random() * .5 + .15, p: Math.random() * Math.PI * 2 });
      }
    }
    size();
    window.addEventListener('resize', size);

    function pizzaCenter() {
      const s = Math.min(W, H);
      return { x: W * .30, y: H * .52, r: s * 0.27 };
    }

    const seedBlobs = [];
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * .74;
      seedBlobs.push({ a, d, r: .035 + Math.random() * .05 });
    }
    const seedTops = [];
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * .62;
      seedTops.push({ a, d, t: i % 3 });
    }

    const ease = (t) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const seg = (p, a, b) => clamp01((p - a) / (b - a));

    function draw(now) {
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);

      const { x: cx, y: cy, r: R } = pizzaCenter();
      const p = progress;

      // إضاءة الفرن في الخلفية
      const heat = seg(p, .55, .85);
      if (heat > 0) {
        const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 3.4);
        gl.addColorStop(0, 'rgba(255,110,40,' + (.20 * heat + Math.sin(t * 4) * .02) + ')');
        gl.addColorStop(.45, 'rgba(190,50,10,' + (.10 * heat) + ')');
        gl.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(0, 0, W, H);
      }

      // ظل تحت البيتزا
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * .92, R * .95, R * .18, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.filter = 'blur(18px)';
      ctx.fill();
      ctx.restore();

      const photoFade = seg(p, .80, .98);
      ctx.save();
      ctx.globalAlpha = 1 - photoFade * .96;
      ctx.translate(cx, cy);
      ctx.rotate(p * .35 + Math.sin(t * .5) * .01);
      const float = Math.sin(t * .9) * 3;
      ctx.translate(0, float);

      // 1) العجينة
      const doughP = ease(seg(p, 0, .18));
      if (doughP > 0) {
        const rr = R * (0.55 + doughP * .45);
        const dg = ctx.createRadialGradient(-rr * .2, -rr * .2, rr * .1, 0, 0, rr);
        dg.addColorStop(0, '#f3ddb4');
        dg.addColorStop(.7, '#e6c793');
        dg.addColorStop(1, '#d3ac74');
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.fillStyle = dg; ctx.fill();
        // حرف منتفخ
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.lineWidth = rr * .13; ctx.strokeStyle = 'rgba(214,175,120,.9)'; ctx.stroke();
      }

      // 2) الصوص
      const sauceP = ease(seg(p, .16, .36));
      if (sauceP > 0) {
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, R * .84, 0, Math.PI * 2); ctx.clip();
        ctx.globalAlpha = sauceP;
        const sg = ctx.createRadialGradient(-R * .2, -R * .2, R * .1, 0, 0, R * .9);
        sg.addColorStop(0, '#d24f26');
        sg.addColorStop(.6, '#b8351a');
        sg.addColorStop(1, '#8d2512');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, 0, R * .84, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 3) الجبنة
      const cheeseP = seg(p, .34, .56);
      if (cheeseP > 0) {
        seedBlobs.forEach((b, i) => {
          const local = clamp01((cheeseP - i / seedBlobs.length * .55) / .45);
          if (local <= 0) return;
          const bx = Math.cos(b.a) * b.d * R, by = Math.sin(b.a) * b.d * R;
          const br = b.r * R * local;
          const cg = ctx.createRadialGradient(bx - br * .3, by - br * .3, br * .1, bx, by, br);
          cg.addColorStop(0, 'rgba(255,251,236,.98)');
          cg.addColorStop(.72, 'rgba(247,233,199,.95)');
          cg.addColorStop(1, 'rgba(233,213,168,.35)');
          ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fillStyle = cg; ctx.fill();
        });
      }

      // 4) النار (وقت الفرن)
      if (heat > 0) {
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2 + t * .2;
          const d = R * (1.05 + Math.sin(t * 3 + i) * .05);
          const h = R * (.18 + Math.random() * .28) * heat;
          const fx = Math.cos(a) * d, fy = Math.sin(a) * d;
          const fg = ctx.createLinearGradient(fx, fy, fx, fy - h);
          fg.addColorStop(0, 'rgba(255,180,80,' + (.55 * heat) + ')');
          fg.addColorStop(.5, 'rgba(255,90,25,' + (.35 * heat) + ')');
          fg.addColorStop(1, 'rgba(255,40,0,0)');
          ctx.beginPath();
          ctx.moveTo(fx - R * .05, fy);
          ctx.quadraticCurveTo(fx, fy - h * .6, fx + Math.sin(t * 5 + i) * R * .04, fy - h);
          ctx.quadraticCurveTo(fx + R * .05, fy - h * .5, fx + R * .05, fy);
          ctx.fillStyle = fg; ctx.fill();
        }
      }

      // 5) الشوي والبقع
      const charP = seg(p, .58, .9);
      if (charP > 0) {
        ctx.save();
        ctx.globalAlpha = charP;
        for (let i = 0; i < 34; i++) {
          const a = (i / 34) * Math.PI * 2 + .3;
          const d = R * (.86 + Math.random() * .16);
          const rr = R * (.012 + Math.random() * .03);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rr, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(40,22,12,.55)';
          ctx.fill();
        }
        ctx.restore();
      }

      // 6) التوبينج
      const topP = seg(p, .62, .82);
      if (topP > 0) {
        seedTops.forEach((tp, i) => {
          const local = clamp01((topP - i / seedTops.length * .5) / .5);
          if (local <= 0) return;
          const tx = Math.cos(tp.a) * tp.d * R, ty = Math.sin(tp.a) * tp.d * R;
          const s = R * .07 * local;
          if (tp.t === 0) { // بيبروني
            ctx.beginPath(); ctx.arc(tx, ty, s, 0, Math.PI * 2);
            ctx.fillStyle = '#a8281c'; ctx.fill();
            ctx.beginPath(); ctx.arc(tx, ty, s * .8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(190,60,40,.9)'; ctx.fill();
          } else if (tp.t === 1) { // ريحان
            ctx.save(); ctx.translate(tx, ty); ctx.rotate(tp.a);
            ctx.beginPath(); ctx.ellipse(0, 0, s * 1.1, s * .6, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#3f6d34'; ctx.fill(); ctx.restore();
          } else { // مشروم
            ctx.beginPath(); ctx.arc(tx, ty, s * .85, 0, Math.PI * 2);
            ctx.fillStyle = '#d9c3a0'; ctx.fill();
          }
        });
      }
      ctx.restore();

      // إيمبرز طايرة
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      embers.forEach((e) => {
        e.y -= e.v * (1 + heat * 1.6);
        e.x += Math.sin(t + e.p) * .25;
        if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; }
        const a = .10 + heat * .5;
        const eg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.s * 6);
        eg.addColorStop(0, 'rgba(255,200,120,' + a + ')');
        eg.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.s * 6, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);

    return {
      setProgress(v) { progress = Math.max(0, Math.min(1, v)); }
    };
  }

  /* ---------------------------------------------------------
     ماكينة البيتزا — 3D interactive
     --------------------------------------------------------- */
  function initMaker() {
    const canvas = document.getElementById('makerCanvas');
    if (!canvas || !window.THREE) return null;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (err) {
      canvas.style.display = 'none';
      canvas.parentElement.classList.add('no-webgl');
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
    camera.position.set(0, 4.15, 4.35);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0x4a3222, 1.25));
    const key = new THREE.DirectionalLight(0xffe3c2, 1.9);
    key.position.set(2.4, 5, 2.2);
    scene.add(key);
    const warm = new THREE.PointLight(0xff6a24, 2.6, 12, 2);
    warm.position.set(-2.4, 1.4, 1.8);
    scene.add(warm);

    // الصينية الخشبية
    const peel = new THREE.Group();
    const woodTex = (function () {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#7a5230'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 220; i++) {
        g.strokeStyle = 'rgba(' + (90 + Math.random() * 40) + ',' + (58 + Math.random() * 30) + ',30,' + (.05 + Math.random() * .12) + ')';
        g.lineWidth = 1 + Math.random() * 2;
        g.beginPath();
        const y = Math.random() * 512;
        g.moveTo(0, y);
        g.bezierCurveTo(170, y + (Math.random() - .5) * 30, 340, y + (Math.random() - .5) * 30, 512, y);
        g.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
      return t;
    })();

    const board = new THREE.Mesh(
      new THREE.CylinderGeometry(2.32, 2.32, .12, 64),
      new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb98a5c, roughness: .95 })
    );
    board.position.y = -.28;
    peel.add(board);
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(.42, .1, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x8a5f36, roughness: .95 })
    );
    handle.position.set(0, -.28, 2.9);
    peel.add(handle);
    scene.add(peel);

    // البيتزا
    const pizza = buildPizzaMesh(1.62, photoPizzaTexture('img-n-hero.webp', 1024));
    pizza.position.y = -.02;
    scene.add(pizza);

    // التوبينج
    const TOPPINGS = {
      pepperoni: { color: 0xa8281c, make: () => new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .04, 18), new THREE.MeshStandardMaterial({ color: 0xa8281c, roughness: .55 })), n: 14 },
      mushroom: { color: 0xd9c3a0, make: () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9c3a0, roughness: .9 })); m.scale.y = .45; return m; }, n: 12 },
      jalapeno: { color: 0x5f8c33, make: () => new THREE.Mesh(new THREE.TorusGeometry(.062, .022, 8, 14), new THREE.MeshStandardMaterial({ color: 0x5f8c33, roughness: .7 })), n: 14 },
      olive: { color: 0x3b3f2a, make: () => new THREE.Mesh(new THREE.TorusGeometry(.055, .022, 8, 14), new THREE.MeshStandardMaterial({ color: 0x3b3f2a, roughness: .8 })), n: 12 },
      basil: { color: 0x3f7a3a, make: () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.105, 10), new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: .8, side: THREE.DoubleSide })); m.scale.x = .6; return m; }, n: 10 },
      cheese: { color: 0xf0d79a, make: () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf7e9bd, roughness: .6 })); m.scale.y = .3; return m; }, n: 16 }
    };

    const groups = {};
    Object.keys(TOPPINGS).forEach((k) => {
      const g = new THREE.Group();
      const spec = TOPPINGS[k];
      for (let i = 0; i < spec.n; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * 1.24;
        const mesh = spec.make();
        mesh.position.set(Math.cos(a) * d, .10 + Math.random() * .012, Math.sin(a) * d);
        mesh.rotation.set(Math.random() * .4, Math.random() * Math.PI * 2, Math.random() * .4);
        g.add(mesh);
      }
      g.visible = false;
      g.scale.setScalar(.001);
      pizza.add(g);
      groups[k] = g;
    });

    function resize() {
      const w = canvas.parentElement.clientWidth, h = canvas.parentElement.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    // سحب للف
    let dragging = false, lastX = 0, vel = 0, rotY = 0, auto = true;
    const vp = canvas.parentElement;
    vp.addEventListener('pointerdown', (e) => { dragging = true; auto = false; lastX = e.clientX; vp.setPointerCapture && vp.setPointerCapture(e.pointerId); });
    window.addEventListener('pointerup', () => { dragging = false; setTimeout(() => { if (!dragging) auto = true; }, 2200); });
    vp.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      vel += dx * 0.006;
    });

    let inView = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((en) => { inView = en.isIntersecting; }), { threshold: .05 }).observe(vp);
    }

    const clock = new THREE.Clock();
    function loop() {
      requestAnimationFrame(loop);
      if (!inView) return;
      const t = clock.getElapsedTime();
      if (!dragging) {
        rotY += vel;
        vel *= 0.94;
        if (auto) rotY += 0.0022;
      } else {
        rotY += vel; vel *= 0.6;
      }
      pizza.rotation.y = rotY;
      pizza.rotation.z = Math.sin(t * .6) * .012;
      warm.intensity = 2.4 + Math.sin(t * 5.5) * .35;
      renderer.render(scene, camera);
    }
    loop();

    return {
      setTopping(name, on) {
        const g = groups[name];
        if (!g) return;
        g.visible = true;
        const from = on ? .001 : 1;
        const to = on ? 1 : .001;
        const start = performance.now();
        const dur = 420;
        (function step() {
          const k = Math.min(1, (performance.now() - start) / dur);
          const e = 1 - Math.pow(1 - k, 3);
          const s = from + (to - from) * e;
          g.scale.setScalar(Math.max(.001, s));
          if (k < 1) requestAnimationFrame(step);
          else if (!on) g.visible = false;
        })();
      }
    };
  }

  window.FORNO3D = { initHero, initBuild, initMaker };
})();
