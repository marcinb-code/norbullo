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
})();
