/*
  Elevated Ag – shared product detail viewer for drones.html and parts.html.
  Product details (description + photos) load live from the Accurate Ag Drones catalog.
*/
(function () {
  var STORE = "https://accurateagdrones.com";
  var ALLOWED_TAGS = {
    P: 1, BR: 1, UL: 1, OL: 1, LI: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, SPAN: 1, DIV: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TD: 1, TH: 1,
    A: 1, IMG: 1, IFRAME: 1, HR: 1, SUP: 1, SUB: 1, BLOCKQUOTE: 1
  };
  var DROP_TAGS = { SCRIPT: 1, STYLE: 1, OBJECT: 1, EMBED: 1, FORM: 1, INPUT: 1, BUTTON: 1, LINK: 1, META: 1, SVG: 1 };
  var VIDEO_HOST = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//i;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function unwrap(el) {
    var parent = el.parentNode;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
  }

  // Keep the description's text and structure, drop the supplier's inline styling and anything unsafe.
  function sanitize(html) {
    var doc = new DOMParser().parseFromString("<div>" + (html || "") + "</div>", "text/html");
    var root = doc.body.firstChild;
    var all = Array.prototype.slice.call(root.querySelectorAll("*")).reverse();

    all.forEach(function (el) {
      var tag = el.tagName;
      if (DROP_TAGS[tag]) { el.remove(); return; }
      if (!ALLOWED_TAGS[tag]) { unwrap(el); return; }

      var src = el.getAttribute("src") || "";
      var href = el.getAttribute("href") || "";

      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        if (["src", "href", "alt", "colspan", "rowspan"].indexOf(a.name) === -1) el.removeAttribute(a.name);
      });

      if (tag === "IFRAME") {
        if (!VIDEO_HOST.test(src)) { el.remove(); return; }
        el.setAttribute("loading", "lazy");
        el.setAttribute("allowfullscreen", "");
        var wrap = doc.createElement("div");
        wrap.className = "pd-video";
        el.parentNode.insertBefore(wrap, el);
        wrap.appendChild(el);
      }

      if (tag === "IMG") {
        if (!/^https?:\/\//i.test(src) && src.indexOf("//") !== 0) { el.remove(); return; }
        el.setAttribute("loading", "lazy");
      }

      if (tag === "A") {
        // Keep customers on our site: links back to the supplier's store become plain text.
        if (!/^https?:\/\//i.test(href) || /accurateagdrones\.com/i.test(href)) { unwrap(el); return; }
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
    });

    // Remove empty paragraphs/spans left behind by the supplier's editor.
    Array.prototype.slice.call(root.querySelectorAll("p, span, div")).forEach(function (el) {
      if (!el.textContent.trim() && !el.querySelector("img, iframe, br")) el.remove();
    });

    return root.innerHTML;
  }

  function sized(src, w) {
    if (!src) return "";
    return src + (src.indexOf("?") === -1 ? "?" : "&") + "width=" + w;
  }

  var modal, lastFocus;

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "pd";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "pd-title");
    modal.hidden = true;
    modal.innerHTML =
      '<div class="pd-backdrop" data-pd-close></div>' +
      '<div class="pd-dialog">' +
        '<button class="pd-close" type="button" data-pd-close aria-label="Close details">&times;</button>' +
        '<div class="pd-grid">' +
          '<div class="pd-gallery"><div class="pd-main"></div><div class="pd-thumbs"></div></div>' +
          '<div class="pd-info">' +
            '<p class="pd-kicker"></p>' +
            '<h2 class="pd-title" id="pd-title"></h2>' +
            '<p class="pd-sku"></p>' +
            '<div class="pd-meta"></div>' +
            '<div class="pd-actions"></div>' +
          "</div>" +
        "</div>" +
        '<div class="pd-desc"></div>' +
      "</div>";
    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-pd-close]")) close();
      var t = e.target.closest("[data-pd-thumb]");
      if (t) {
        modal.querySelector(".pd-main img").src = t.getAttribute("data-pd-thumb");
        modal.querySelectorAll("[data-pd-thumb]").forEach(function (b) { b.classList.toggle("is-active", b === t); });
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) close();
    });
    return modal;
  }

  function setGallery(images, title) {
    var main = modal.querySelector(".pd-main");
    var thumbs = modal.querySelector(".pd-thumbs");
    if (!images || !images.length) {
      main.innerHTML = "";
      thumbs.innerHTML = "";
      return;
    }
    main.innerHTML = '<img src="' + esc(sized(images[0], 900)) + '" alt="' + esc(title) + '" />';
    thumbs.innerHTML = images.length > 1 ? images.slice(0, 10).map(function (src, i) {
      return '<button type="button" class="pd-thumb' + (i === 0 ? " is-active" : "") + '" data-pd-thumb="' + esc(sized(src, 900)) + '" aria-label="Photo ' + (i + 1) + '">' +
        '<img src="' + esc(sized(src, 160)) + '" alt="" loading="lazy" /></button>';
    }).join("") : "";
  }

  /*
    open({
      title, kicker, sku, images: [urls], html (raw description),
      metaHTML, actionsHTML, handle (to load description/photos live), hash
    })
  */
  function open(opts) {
    ensureModal();
    lastFocus = document.activeElement;
    modal.querySelector(".pd-kicker").textContent = opts.kicker || "";
    modal.querySelector(".pd-title").textContent = opts.title || "";
    var sku = modal.querySelector(".pd-sku");
    sku.textContent = opts.sku || "";
    sku.hidden = !opts.sku;
    modal.querySelector(".pd-meta").innerHTML = opts.metaHTML || "";
    modal.querySelector(".pd-actions").innerHTML = opts.actionsHTML || "";
    setGallery(opts.images, opts.title);

    var desc = modal.querySelector(".pd-desc");
    if (opts.html != null) {
      desc.innerHTML = descBlock(opts.html);
    } else if (opts.handle) {
      desc.innerHTML = '<p class="pd-loading">Loading details...</p>';
      fetch(STORE + "/products/" + encodeURIComponent(opts.handle) + ".json")
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) {
          var p = j.product || {};
          if (!opts.images || !opts.images.length) setGallery((p.images || []).map(function (i) { return i.src; }), opts.title);
          else if (p.images && p.images.length > opts.images.length) setGallery(p.images.map(function (i) { return i.src; }), opts.title);
          desc.innerHTML = descBlock(p.body_html || "");
        })
        .catch(function () {
          desc.innerHTML = '<p class="pd-loading">Details are unavailable right now. Call us for specs and package options.</p>';
        });
    } else {
      desc.innerHTML = "";
    }

    modal.hidden = false;
    document.body.classList.add("pd-open");
    modal.querySelector(".pd-dialog").scrollTop = 0;
    modal.querySelector(".pd-close").focus();

    if (opts.hash) {
      try { history.replaceState(null, "", "#" + opts.hash); } catch (e) {}
    }
  }

  function descBlock(html) {
    var clean = sanitize(html);
    if (!clean.replace(/<[^>]+>/g, "").trim()) return "";
    return '<h3 class="pd-desc-title">Details</h3><div class="pd-desc-body">' + clean + "</div>";
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("pd-open");
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function hashValue(key) {
    var m = location.hash.match(new RegExp("^#" + key + "=(.+)$"));
    return m ? decodeURIComponent(m[1]) : "";
  }

  window.EADSProduct = {
    open: open,
    close: close,
    sanitize: sanitize,
    esc: esc,
    hashValue: hashValue,
    actions: function () { return modal ? modal.querySelector(".pd-actions") : null; },
    meta: function () { return modal ? modal.querySelector(".pd-meta") : null; }
  };
})();
