/* Single-page home: nav, parallax hero, reveal-on-scroll, starfield,
   project overlay panel and PDF.js CV viewer. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var body = document.body;

  /* ------------------------------------------------------------ NAV */
  var nav = document.querySelector("[data-nav]");
  var toggle = document.querySelector("[data-nav-toggle]");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", function () {
    setMenu(!nav.classList.contains("is-open"));
  });

  nav.addEventListener("click", function (e) {
    if (e.target.closest("a, button.nav__cv")) setMenu(false);
  });

  // Highlight the nav link of the section in view
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-section-link]"));
  var byId = {};
  links.forEach(function (a) {
    byId[a.getAttribute("href").slice(1)] = a;
  });

  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) {
            a.classList.remove("is-active");
          });
          var link = byId[en.target.id];
          if (link) link.classList.add("is-active");
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main > section[id]").forEach(function (s) {
      spy.observe(s);
    });
  }

  /* ------------------------------------------- SCROLL: NAV + PARALLAX */
  var hero = document.querySelector(".hero");
  var heroImg = document.querySelector("[data-parallax]");
  var heroFade = document.querySelectorAll("[data-hero-fade]");
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    nav.classList.toggle("is-solid", y > 40);

    if (!reduceMotion && hero) {
      var h = hero.offsetHeight;
      if (y <= h) {
        // background drifts slower than the page; content lifts and fades
        heroImg.style.transform = "translate3d(0," + (y * 0.38).toFixed(1) + "px,0) scale(" + (1.06 + y / h / 10).toFixed(4) + ")";
        var p = Math.min(y / (h * 0.75), 1);
        for (var i = 0; i < heroFade.length; i++) {
          heroFade[i].style.transform = "translate3d(0," + (y * (i ? 0.12 : 0.2)).toFixed(1) + "px,0)";
          heroFade[i].style.opacity = (1 - p).toFixed(3);
        }
      }
    }
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  /* ------------------------------------------------- REVEAL ON SCROLL */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var ro = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            ro.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el) {
      ro.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* -------------------------------------------------------- STARFIELD */
  (function starfield() {
    var c = document.querySelector(".starfield");
    if (!c || !c.getContext) return;
    var ctx = c.getContext("2d");
    var stars = [];
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w,
      h,
      raf,
      last = 0;

    function build() {
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round((w * h) / 5200);
      stars = [];
      for (var i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() < 0.08 ? Math.random() * 1.1 + 0.8 : Math.random() * 0.7 + 0.2,
          a: Math.random() * 0.6 + 0.2,
          s: Math.random() * 0.002 + 0.0006,
          o: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.18,
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = reduceMotion ? s.a : s.a * (0.55 + 0.45 * Math.sin(t * s.s + s.o));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.warm ? "#f3d9a4" : "#dfe6ff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.2832);
        ctx.fill();
      }
    }

    function loop(t) {
      raf = window.requestAnimationFrame(loop);
      if (t - last < 50) return; // ~20 fps is plenty for twinkling
      last = t;
      draw(t);
    }

    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        build();
        draw(performance.now());
      }, 200);
    });

    build();
    if (reduceMotion) {
      draw(0);
    } else {
      raf = window.requestAnimationFrame(loop);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) window.cancelAnimationFrame(raf);
        else raf = window.requestAnimationFrame(loop);
      });
    }
  })();

  /* ------------------------------------------------ OVERLAY HELPERS */
  var openOverlay = null;
  var lastFocus = null;

  function lock(on) {
    if (on) {
      var sb = window.innerWidth - document.documentElement.clientWidth;
      body.style.paddingRight = sb > 0 ? sb + "px" : "";
      body.classList.add("is-locked");
    } else {
      body.style.paddingRight = "";
      body.classList.remove("is-locked");
    }
  }

  function showOverlay(el) {
    if (openOverlay && openOverlay !== el) hideOverlay(openOverlay, true);
    lastFocus = document.activeElement;
    el.hidden = false;
    lock(true);
    // next frame so the slide-up transition runs
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        el.classList.add("is-open");
      });
    });
    openOverlay = el;
    var focusTarget = el.querySelector(".panel, .cv");
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function hideOverlay(el, instant) {
    el.classList.remove("is-open");
    openOverlay = null;
    lock(false);
    var done = function () {
      el.hidden = true;
    };
    if (instant || reduceMotion) done();
    else setTimeout(done, 450);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener("keydown", function (e) {
    if (!openOverlay) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeCurrent();
    } else if (e.key === "Tab") {
      // keep keyboard focus inside the open overlay
      var f = openOverlay.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0],
        lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.querySelectorAll(".overlay").forEach(function (ov) {
    ov.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) closeCurrent();
    });
  });

  function clearHash() {
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  function closeCurrent() {
    if (!openOverlay) return;
    hideOverlay(openOverlay);
    clearHash();
  }

  /* ---------------------------------------------------- PROJECT PANEL */
  var panel = document.getElementById("project-panel");
  var panelBody = panel.querySelector("[data-panel-body]");
  var panelPage = panel.querySelector("[data-panel-page]");

  function openProject(id, fromHash) {
    var tpl = document.getElementById("tpl-" + id);
    if (!tpl) return false;
    panelBody.innerHTML = "";
    panelBody.appendChild(tpl.content.cloneNode(true));
    panelBody.scrollTop = 0;
    // only accept a site-relative or http(s) URL for the "Open as page" link
    var pageUrl = tpl.getAttribute("data-url") || "";
    panelPage.href = /^(\/(?!\/)|https?:\/\/)/.test(pageUrl) ? pageUrl : "#";
    // let figures load lazily inside the panel and fall back from missing webp sizes
    panelBody.querySelectorAll("img").forEach(function (img) {
      img.loading = "lazy";
    });
    if (!fromHash) history.replaceState(null, "", "#" + id);
    showOverlay(panel);
    return true;
  }

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-open-project]");
    if (!trigger) return;
    e.preventDefault();
    openProject(trigger.getAttribute("data-open-project"));
  });

  /* -------------------------------------------------------- CV VIEWER */
  var cv = document.getElementById("cv-viewer");
  var pagesEl = cv.querySelector("[data-cv-pages]");
  var statusEl = cv.querySelector("[data-cv-status]");
  var zoomLabel = cv.querySelector("[data-zoom-label]");
  var pdfDoc = null;
  var pdfLoading = null;
  var zoom = 1;
  var renderToken = 0;

  function loadPdf() {
    if (pdfLoading) return pdfLoading;
    // resolve against the page (not this script) so relative paths work too
    var base = new URL((window.HOME && window.HOME.pdfjs) || "/assets/js/pdfjs/", document.baseURI).href;
    pdfLoading = import(base + "pdf.min.mjs")
      .then(function (lib) {
        lib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.mjs";
        return lib.getDocument(pagesEl.getAttribute("data-src")).promise;
      })
      .then(function (doc) {
        pdfDoc = doc;
        return doc;
      });
    return pdfLoading;
  }

  function renderPdf() {
    if (!pdfDoc) return;
    var token = ++renderToken;
    var avail = pagesEl.clientWidth - (window.innerWidth < 640 ? 24 : 48);
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var chain = Promise.resolve();
    var canvases = [];

    for (var n = 1; n <= pdfDoc.numPages; n++) {
      (function (num) {
        chain = chain.then(function () {
          if (token !== renderToken) return;
          return pdfDoc.getPage(num).then(function (page) {
            if (token !== renderToken) return;
            var base = page.getViewport({ scale: 1 });
            var cssScale = Math.min(avail / base.width, 1.6) * zoom;
            var vp = page.getViewport({ scale: cssScale * dpr });
            var canvas = document.createElement("canvas");
            canvas.className = "pdf-page";
            canvas.width = Math.floor(vp.width);
            canvas.height = Math.floor(vp.height);
            canvas.style.width = Math.floor(vp.width / dpr) + "px";
            canvas.style.height = Math.floor(vp.height / dpr) + "px";
            canvas.setAttribute("role", "img");
            canvas.setAttribute("aria-label", "CV page " + num);
            canvases.push(canvas);
            return page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
          });
        });
      })(n);
    }

    chain.then(function () {
      if (token !== renderToken) return;
      var keep = pagesEl.scrollTop;
      pagesEl.innerHTML = "";
      canvases.forEach(function (c) {
        pagesEl.appendChild(c);
      });
      pagesEl.scrollTop = keep;
    });
  }

  function openCv(fromHash) {
    showOverlay(cv);
    if (!fromHash) history.replaceState(null, "", "#cv");
    if (pdfDoc) return;
    loadPdf()
      .then(function () {
        renderPdf();
      })
      .catch(function () {
        // build the fallback with DOM methods rather than HTML strings
        var link = document.createElement("a");
        link.href = pagesEl.getAttribute("data-src");
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Open the PDF";
        statusEl.textContent = "The CV preview couldn’t load here. ";
        statusEl.appendChild(link);
        statusEl.appendChild(document.createTextNode(" instead."));
      });
  }

  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-open-cv]")) return;
    e.preventDefault();
    openCv();
  });

  cv.querySelectorAll("[data-zoom]").forEach(function (b) {
    b.addEventListener("click", function () {
      var step = Number(b.getAttribute("data-zoom"));
      zoom = Math.max(0.5, Math.min(2.5, Math.round((zoom + step * 0.25) * 100) / 100));
      zoomLabel.textContent = Math.round(zoom * 100) + "%";
      renderPdf();
    });
  });

  var rz;
  window.addEventListener("resize", function () {
    if (openOverlay !== cv) return;
    clearTimeout(rz);
    rz = setTimeout(renderPdf, 250);
  });

  /* ------------------------------------------- EMAIL: COPY + MENU */
  var emailEl = document.querySelector("[data-email]");
  var menu = document.querySelector("[data-email-menu]");
  var toast = document.querySelector("[data-toast]");
  var toastTimer;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-shown");
    }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      ok ? resolve() : reject();
    });
  }

  function hideMenu() {
    if (!menu.hidden) menu.hidden = true;
  }

  if (emailEl && menu) {
    emailEl.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      var x = e.clientX,
        y = e.clientY;
      if (!x && !y) {
        // opened from the keyboard: place it under the address
        var r = emailEl.getBoundingClientRect();
        x = r.left + 12;
        y = r.bottom + 6;
      }
      menu.hidden = false;
      var mw = menu.offsetWidth,
        mh = menu.offsetHeight;
      menu.style.left = Math.min(x, window.innerWidth - mw - 8) + "px";
      menu.style.top = Math.min(y, window.innerHeight - mh - 8) + "px";
      menu.querySelector("button, a").focus({ preventScroll: true });
    });

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-copy-email]");
      if (btn) {
        copyText(emailEl.getAttribute("data-email")).then(
          function () {
            showToast("Email address copied");
          },
          function () {
            showToast("Couldn’t copy. Select the address instead.");
          }
        );
      }
      if (!e.target.closest("[data-email-menu]") || btn || e.target.closest("a")) hideMenu();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) {
        hideMenu();
        emailEl.focus({ preventScroll: true });
      }
    });
    window.addEventListener("scroll", hideMenu, { passive: true });
    window.addEventListener("resize", hideMenu);
  }

  /* ------------------------------- ORBITING PLANET + ACCRETING DUST */
  (function orbit() {
    var cv = document.querySelector("[data-orbit]");
    var ring = document.querySelector(".orbit");
    if (!cv || !cv.getContext || reduceMotion) return;
    ring.classList.add("is-js");
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, R, cx, cy;
    var PERIOD = 40000; // ms per orbit
    var TILT = -0.4; // orientation of the little disk
    var parts = [];
    var last = performance.now();
    var spawnAcc = 0;
    var raf;

    function size() {
      var r = cv.getBoundingClientRect();
      W = r.width;
      H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2;
      cy = H / 2;
      R = W / 1.24 / 2; // the canvas is 124% of the orbit ring
    }

    function spawn() {
      var r0 = 15 + Math.random() * 17;
      parts.push({
        r0: r0,
        r1: 3.5 + Math.random() * 5,
        r: r0,
        th: Math.random() * Math.PI * 2,
        age: 0,
        life: 2600 + Math.random() * 1800,
        tau: 1100 + Math.random() * 700,
        size: 0.45 + Math.random() * 0.85,
      });
    }

    function frame(now) {
      raf = window.requestAnimationFrame(frame);
      var dt = Math.min(now - last, 50);
      last = now;
      if (window.pageYOffset > hero.offsetHeight) return; // off screen

      var a = Math.PI + (2 * Math.PI * now) / PERIOD;
      var px = cx + R * Math.cos(a),
        py = cy + R * Math.sin(a);

      spawnAcc += dt * 0.018; // ~18 particles a second
      while (spawnAcc >= 1 && parts.length < 70) {
        spawn();
        spawnAcc -= 1;
      }

      ctx.clearRect(0, 0, W, H);
      var ct = Math.cos(TILT),
        st = Math.sin(TILT);

      // faint glow of the forming disk
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(TILT);
      ctx.scale(1, 0.38);
      var dg = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
      dg.addColorStop(0, "rgba(255,205,140,0.16)");
      dg.addColorStop(1, "rgba(255,205,140,0)");
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, 6.2832);
      ctx.fill();
      ctx.restore();

      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.age += dt;
        if (p.age >= p.life) {
          parts.splice(i, 1);
          continue;
        }
        // spiral inwards, faster when closer (roughly Keplerian)
        p.r = p.r1 + (p.r0 - p.r1) * Math.exp(-p.age / p.tau);
        p.th += (dt / 1000) * 2.4 * Math.pow(10 / p.r, 1.5);
        var lx = p.r * Math.cos(p.th),
          ly = p.r * Math.sin(p.th) * 0.38;
        var x = px + lx * ct - ly * st,
          y = py + lx * st + ly * ct;
        var f = Math.sin((Math.PI * p.age) / p.life);
        ctx.globalAlpha = 0.5 * f * f;
        ctx.fillStyle = "#ffd9a6";
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // the planet itself
      var glow = ctx.createRadialGradient(px, py, 0, px, py, 15);
      glow.addColorStop(0, "rgba(240,180,100,0.55)");
      glow.addColorStop(1, "rgba(240,180,100,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 15, 0, 6.2832);
      ctx.fill();
      var body = ctx.createRadialGradient(px - 2, py - 2, 0.5, px, py, 6);
      body.addColorStop(0, "#ffe7b5");
      body.addColorStop(0.6, "#c98b43");
      body.addColorStop(1, "#6b4320");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, 6.2832);
      ctx.fill();
    }

    size();
    window.addEventListener("resize", size);
    raf = window.requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) window.cancelAnimationFrame(raf);
      else {
        last = performance.now();
        raf = window.requestAnimationFrame(frame);
      }
    });
  })();

  /* -------------------------------------------------- DEEP LINKS (#…) */
  function routeHash() {
    var id = decodeURIComponent(window.location.hash.slice(1));
    if (id === "cv") {
      if (openOverlay !== cv) openCv(true);
    } else if (document.getElementById("tpl-" + id)) {
      openProject(id, true);
    } else if (openOverlay) {
      hideOverlay(openOverlay);
    }
  }

  window.addEventListener("hashchange", routeHash);
  if (window.location.hash) routeHash();
})();
