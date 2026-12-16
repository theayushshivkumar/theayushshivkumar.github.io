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
    panelPage.href = tpl.getAttribute("data-url");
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
        statusEl.innerHTML =
          'The CV preview couldn’t load here. <a href="' +
          pagesEl.getAttribute("data-src") +
          '" target="_blank" rel="noopener">Open the PDF</a> instead.';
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
