/* norbullo.com — minimalny JS: menu mobilne, nagłówek po przewinięciu,
   formularz (fetch do Workera), przyciski „udostępnij". Bez bibliotek. */
(function () {
  "use strict";

  var head = document.querySelector(".site-head");
  var toggle = document.querySelector(".nav-toggle");

  /* --- menu mobilne --- */
  if (head && toggle) {
    toggle.addEventListener("click", function () {
      var open = head.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && head.classList.contains("is-open")) {
        head.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
    head.addEventListener("click", function (e) {
      if (e.target.closest(".nav a") && head.classList.contains("is-open")) {
        head.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* --- nagłówek pełny po przewinięciu --- */
  if (head) {
    var solid = function () {
      var on = window.scrollY > 60;
      head.classList.toggle("is-solid", on);
    };
    solid();
    window.addEventListener("scroll", solid, { passive: true });
  }

  /* --- formularz kontaktowy --- */
  var form = document.querySelector(".contact__form");
  if (form) {
    var status = form.querySelector(".contact__status");
    var endpoint = form.getAttribute("data-endpoint") || form.getAttribute("action");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = status.getAttribute("data-ok");
      var err = status.getAttribute("data-err");
      var sending = status.getAttribute("data-sending") || "…";
      status.className = "contact__status";
      status.textContent = sending;
      form.setAttribute("aria-busy", "true");

      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      if (data.website) { // honeypot
        status.textContent = ok;
        status.classList.add("is-ok");
        form.removeAttribute("aria-busy");
        form.reset();
        return;
      }
      data.page = location.href;
      data.lang = document.documentElement.lang || "pl";

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (r) { return r.ok ? r.json().catch(function () { return {}; }) : Promise.reject(r); })
        .then(function () {
          status.textContent = ok;
          status.classList.add("is-ok");
          form.reset();
        })
        .catch(function () {
          status.textContent = err;
          status.classList.add("is-err");
        })
        .then(function () { form.removeAttribute("aria-busy"); });
    });
  }

  /* --- udostępnianie --- */
  document.querySelectorAll("[data-share]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.getAttribute("data-share");
      var url = location.href;
      var title = document.title;
      if (kind === "fb") {
        window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url), "_blank", "noopener");
      } else if (kind === "copy") {
        var done = function () {
          var old = btn.textContent;
          btn.textContent = btn.getAttribute("data-copied") || "OK";
          setTimeout(function () { btn.textContent = old; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(function () {});
        } else {
          var i = document.createElement("input");
          i.value = url;
          document.body.appendChild(i);
          i.select();
          try { document.execCommand("copy"); done(); } catch (_) {}
          document.body.removeChild(i);
        }
      } else if (kind === "mail") {
        location.href = "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(url);
      }
    });
  });

  /* --- odtwarzacz podglądu utworu (sklep) --- */
  var fmtTime = function (sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    sec = Math.round(sec);
    return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
  };

  Array.prototype.forEach.call(document.querySelectorAll(".track-player"), function (root) {
    var src = root.getAttribute("data-audio");
    if (!src) return;
    var audio = new Audio();
    audio.preload = "metadata";
    audio.src = src;

    var btn = root.querySelector(".tp-play");
    var bar = root.querySelector(".tp-progress");
    var fill = root.querySelector(".tp-fill");
    var time = root.querySelector(".tp-time");
    var playing = false;
    var labelPlay = root.getAttribute("data-label-play") || "Odtwórz";
    var labelPause = root.getAttribute("data-label-pause") || "Zatrzymaj";

    var paint = function () {
      var dur = audio.duration;
      var pct = dur && isFinite(dur) ? Math.min(100, (audio.currentTime / dur) * 100) : 0;
      if (fill) fill.style.width = pct + "%";
      if (bar) bar.setAttribute("aria-valuenow", String(Math.round(pct)));
      if (time) time.textContent = fmtTime(audio.currentTime) + " / " + fmtTime(dur || 0);
    };

    var setState = function (on) {
      playing = on;
      root.classList.toggle("is-playing", on);
      if (btn) btn.setAttribute("aria-label", on ? labelPause : labelPlay);
    };

    audio.addEventListener("loadedmetadata", paint);
    audio.addEventListener("timeupdate", paint);
    audio.addEventListener("play", function () { setState(true); });
    audio.addEventListener("pause", function () { setState(false); });
    audio.addEventListener("ended", function () { setState(false); audio.currentTime = 0; paint(); });

    if (btn) {
      btn.addEventListener("click", function () {
        if (playing) {
          audio.pause();
        } else {
          var pr = audio.play();
          if (pr && pr.catch) {
            pr.catch(function () {
              if (time) time.textContent = "niedostępne";
            });
          }
        }
      });
    }

    if (bar) {
      bar.addEventListener("click", function (e) {
        if (!audio.duration || !isFinite(audio.duration)) return;
        var r = bar.getBoundingClientRect();
        var ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        audio.currentTime = ratio * audio.duration;
        paint();
      });
    }

    paint();
  });

  /* --- rozwijana lista utworów --- */
  Array.prototype.forEach.call(document.querySelectorAll(".tp-list-toggle"), function (t) {
    var id = t.getAttribute("aria-controls");
    var list = id ? document.getElementById(id) : null;
    if (!list) return;
    t.addEventListener("click", function () {
      var open = t.getAttribute("aria-expanded") === "true";
      t.setAttribute("aria-expanded", open ? "false" : "true");
      list.hidden = open;
    });
  });

})();
