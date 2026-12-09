/* ==========================================================
   Yasir Ali — portfolio · main.js
   1. Sticky nav: adds a frosted background once the page scrolls.
   2. Footer: "Yasir Ali" drawn as interactive particles.
   ========================================================== */

(function () {
  "use strict";

  /* ---------- 1. Sticky nav ---------- */
  var nav = document.querySelector(".nav");
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle("is-stuck", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Reveal on scroll ----------
     Elements with [data-reveal] fade up when they enter the viewport. */
  var revealEls = document.querySelectorAll("[data-reveal], .site-footer");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Smooth scrolling ----------
     Eases mouse-wheel AND trackpad scrolling on desktop (Lenis-style):
     the page glides to where you scrolled instead of jumping. Touch
     screens, the keyboard and the scrollbar keep native scrolling, and
     in-page links (#…) glide too. Off for "reduce motion". */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && !reduceMotion) {
    var target = window.scrollY, current = window.scrollY, ticking = false, last = 0;
    var SMOOTH = 0.09;                       // lower = silkier, higher = snappier

    var maxScroll = function () {
      return document.documentElement.scrollHeight - window.innerHeight;
    };
    var step = function (now) {
      var dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      // frame-rate independent easing
      current += (target - current) * (1 - Math.pow(1 - SMOOTH, dt / 16.7));
      if (Math.abs(target - current) < 0.4) current = target;
      window.scrollTo({ top: current, behavior: "instant" });
      if (current !== target) requestAnimationFrame(step);
      else { ticking = false; last = 0; }
    };
    var run = function () { if (!ticking) { ticking = true; requestAnimationFrame(step); } };
    var scrollToY = function (y) {
      if (!ticking) current = window.scrollY;
      target = Math.max(0, Math.min(maxScroll(), y));
      run();
    };

    window.addEventListener("wheel", function (e) {
      // Leave pinch-zoom and sideways swipes native.
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var delta = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      scrollToY((ticking ? target : window.scrollY) + delta);
    }, { passive: false });

    // In-page links glide to their section.
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute("href").length < 2) return;
      var el = document.getElementById(a.getAttribute("href").slice(1));
      if (!el) return;
      e.preventDefault();
      scrollToY(el.getBoundingClientRect().top + window.scrollY - 100);  // clear the sticky nav
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    });

    // Scrolled by keys or scrollbar mid-glide: hand control back.
    window.addEventListener("scroll", function () {
      if (!ticking || Math.abs(window.scrollY - current) > 2) {
        target = current = window.scrollY;
      }
    }, { passive: true });
  }

  /* ---------- About: photo carousel ----------
     Dots are built from the slides. Click a dot, swipe, or use the
     arrow keys; it also advances on its own every 5s (paused on hover). */
  var carousel = document.querySelector(".carousel");
  if (carousel) {
    var slides = carousel.querySelectorAll(".carousel__slide");
    var dotsWrap = carousel.querySelector(".carousel__dots");
    var caption = document.querySelector(".about__caption");
    var cur = 0, auto = 0;
    var dots = Array.prototype.map.call(slides, function (sl, i) {
      var b = document.createElement("button");
      b.className = "carousel__dot";
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "Photo " + (i + 1) + " of " + slides.length);
      b.addEventListener("click", function () { go(i); restart(); });
      dotsWrap.appendChild(b);
      return b;
    });
    var go = function (i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (sl, k) {
        sl.classList.toggle("is-active", k === cur);
        sl.setAttribute("aria-hidden", k === cur ? "false" : "true");
      });
      dots.forEach(function (d, k) { d.setAttribute("aria-selected", k === cur ? "true" : "false"); });
      if (caption) caption.textContent = slides[cur].getAttribute("data-caption") || "";
    };
    var restart = function () {
      clearInterval(auto);
      if (!reduceMotion && slides.length > 1) auto = setInterval(function () { go(cur + 1); }, 5000);
    };
    carousel.addEventListener("mouseenter", function () { clearInterval(auto); });
    carousel.addEventListener("mouseleave", restart);
    carousel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { go(cur + 1); restart(); }
      if (e.key === "ArrowLeft") { go(cur - 1); restart(); }
    });
    var sx = null;
    carousel.addEventListener("pointerdown", function (e) { sx = e.clientX; });
    carousel.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
    });
    go(0);
    restart();
  }

  /* ---------- Case study: "On this page" highlights the chapter in view ---------- */
  var tocLinks = document.querySelectorAll(".cs-toc__link");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
        var link = byId[e.target.id];
        if (link) { link.classList.add("is-active"); link.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* ---------- Footer B: video ----------
     Plays only while the footer is on screen; stays on the still
     frame for people who prefer reduced motion. */
  var footVideo = document.querySelector(".footer-media__video");
  if (footVideo) {
    if (reduceMotion) {
      footVideo.removeAttribute("autoplay");
      footVideo.pause();
    } else if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { var p = footVideo.play(); if (p && p.catch) p.catch(function () {}); }
        else footVideo.pause();
      }).observe(footVideo);
    }
  }

  /* ---------- 2. Particle wordmark ----------
     "Yasir Ali" is redrawn as small dots. When the footer appears the dots
     drift in and settle into the word; the cursor (or a finger) pushes
     them away and they spring back. Uses the same size, position and
     fading colour as the Figma wordmark. */
  var canvas = document.getElementById("footer-particles");
  var wordEl = document.querySelector(".footer-bg__wordmark");
  var footerEl = document.querySelector(".site-footer");
  if (!canvas || !wordEl || !footerEl || reduceMotion || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var parts = [], W = 0, H = 0, running = false, visible = false, revealed = false;
  var mouse = { x: -9999, y: -9999, active: false };
  var BASE = [160, 160, 214];          // slightly deeper than #CCCCEA so dots read as solid

  function buildDots() {
    var box = canvas.getBoundingClientRect();
    var wr = wordEl.getBoundingClientRect();
    W = box.width; H = box.height;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    var cs = getComputedStyle(wordEl);
    var fs = parseFloat(cs.fontSize);
    var font = cs.fontWeight + " " + fs + "px " + cs.fontFamily;

    // Draw the word off-screen at the exact spot the HTML wordmark sits.
    var off = document.createElement("canvas");
    off.width = Math.ceil(W); off.height = Math.ceil(H);
    var o = off.getContext("2d");
    o.font = font;
    o.textBaseline = "alphabetic";
    var m = o.measureText(wordEl.textContent);
    var asc = m.fontBoundingBoxAscent || fs * 0.97;
    var desc = m.fontBoundingBoxDescent || fs * 0.24;
    var left = wr.left - box.left;
    var top = wr.top - box.top;
    var baseline = top + (wr.height - (asc + desc)) / 2 + asc;
    // Fade runs from the top of the letters to where they are cropped.
    var glyphTop = baseline - (m.actualBoundingBoxAscent || fs * 0.73);
    var glyphBottom = Math.min(H, baseline + (m.actualBoundingBoxDescent || 0));
    o.fillStyle = "#000";
    o.fillText(wordEl.textContent, left, baseline);

    var gap = Math.max(4, Math.round(fs / 64));     // ~6px on desktop, 4px on phones
    var size = Math.max(2, gap * 0.55);
    var data = o.getImageData(0, 0, off.width, off.height).data;
    var old = parts;
    parts = [];
    for (var y = 0; y < off.height; y += gap) {
      for (var x = 0; x < off.width; x += gap) {
        if (data[(y * off.width + x) * 4 + 3] > 128) {
          // Same top-to-bottom fade as the Figma gradient.
          var t = Math.min(1, Math.max(0, (y - glyphTop) / (glyphBottom - glyphTop)));
          var a = 1 - Math.pow(t, 1.3) * 0.92;
          var prev = old[parts.length];
          parts.push({
            hx: x, hy: y,
            x: prev ? prev.x : x + (Math.random() - 0.5) * 260,
            y: prev ? prev.y : y + 120 + Math.random() * 220,
            vx: 0, vy: 0,
            a: Math.round(a * 10) / 10,
            s: size
          });
        }
      }
    }
    // Group by alpha so each colour is set once per frame.
    parts.sort(function (p, q) { return p.a - q.a; });
    if (!revealed) parts.forEach(function (p) { p.x = p.hx + (Math.random() - 0.5) * 260; p.y = p.hy + 120 + Math.random() * 220; });
    document.documentElement.classList.add("has-particles");
    drawDots();
  }

  var RADIUS = 110, SPRING = 0.045, FRICTION = 0.84, PUSH = 7;
  function tickDots() {
    var moving = false;
    var hold = !revealed;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!hold) {
        p.vx += (p.hx - p.x) * SPRING;
        p.vy += (p.hy - p.y) * SPRING;
      }
      if (mouse.active) {
        var dx = p.x - mouse.x, dy = p.y - mouse.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < RADIUS * RADIUS) {
          var d = Math.sqrt(d2) || 1;
          var f = (1 - d / RADIUS) * PUSH;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
      }
      p.vx *= FRICTION; p.vy *= FRICTION;
      p.x += p.vx; p.y += p.vy;
      if (Math.abs(p.vx) > 0.02 || Math.abs(p.vy) > 0.02 || Math.abs(p.hx - p.x) > 0.3 || Math.abs(p.hy - p.y) > 0.3) moving = true;
    }
    drawDots();
    if ((moving || mouse.active) && visible) requestAnimationFrame(tickDots);
    else running = false;
  }

  function drawDots() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var cur = -1;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.a !== cur) {
        cur = p.a;
        ctx.fillStyle = "rgba(" + BASE[0] + "," + BASE[1] + "," + BASE[2] + "," + (revealed ? cur : 0) + ")";
      }
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
  }

  function startDots() { if (!running && visible) { running = true; requestAnimationFrame(tickDots); } }

  footerEl.addEventListener("pointermove", function (e) {
    var b = canvas.getBoundingClientRect();
    mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; mouse.active = true;
    startDots();
  });
  footerEl.addEventListener("pointerleave", function () { mouse.active = false; startDots(); });

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !revealed) { revealed = true; }
    if (visible) startDots();
  }, { threshold: 0.15 }).observe(canvas);

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { buildDots(); startDots(); }, 200);
  });

  (document.fonts && document.fonts.load ? document.fonts.load("600 100px Inter") : Promise.resolve())
    .then(buildDots, buildDots);
})();
