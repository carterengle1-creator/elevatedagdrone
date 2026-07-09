/*
  Elevated Ag site behavior + CMS content loading.

  How the CMS works:
  - The locked layout lives in index.html + styles.css.
  - Editable copy and image paths live in /content/site.json.
  - Decap CMS updates that JSON file through /admin.
  - This script fetches /content/site.json and safely hydrates the existing design
    without exposing layout, colors, spacing, or animation controls to the editor.
*/

const siteHeader = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = document.querySelectorAll('.site-nav-links a[href^="#"]');
const navMenuLinks = document.querySelectorAll('.site-nav a[href]');
const sectionJumpLinks = document.querySelectorAll('a[href^="#"]:not([href="#"])');
const trackedSections = document.querySelectorAll("section[id]");
const revealItems = document.querySelectorAll(".reveal");
const heroModelCard = document.querySelector(".hero-drone-card");
const heroModel = document.querySelector(".hero-model-viewer");
const heroModelFallback = document.querySelector(".hero-model-fallback");
const heroModelFallbackMessage = document.querySelector(".hero-model-fallback-message");
const galleryTrack = document.querySelector(".gallery-slider-track");
const gallerySlides = document.querySelectorAll(".gallery-slide");
const galleryPrev = document.querySelector(".gallery-control-prev");
const galleryNext = document.querySelector(".gallery-control-next");
const galleryDots = document.querySelectorAll("[data-gallery-dot]");
const galleryCount = document.querySelector(".gallery-slider-count");
const galleryStage = document.querySelector(".gallery-stage");
const faqItems = document.querySelectorAll(".faq-item");
const quoteForm = document.querySelector("#quote-form");
const quoteFormNote = document.querySelector("#form-note");
const submitButton = quoteForm?.querySelector('button[type="submit"]');
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

window.requestAnimationFrame(() => {
  document.body.classList.add("page-loaded");
});

const setText = (selector, value) => {
  const element = document.querySelector(selector);
  if (element && typeof value === "string" && value.trim()) {
    element.textContent = value;
  }
};

const setTextAll = (selector, value) => {
  if (typeof value !== "string" || !value.trim()) {
    return;
  }

  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = value;
  });
};

const setImage = (element, imagePath, altText) => {
  if (!element || !imagePath) {
    return;
  }

  element.src = imagePath;

  if (altText) {
    element.alt = altText;
  }
};

const phoneToTel = (phoneNumber) => {
  const digits = String(phoneNumber || "").replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.length === 11 && digits.startsWith("1")) {
    return `tel:+${digits}`;
  }

  if (digits.length === 10) {
    return `tel:+1${digits}`;
  }

  return `tel:+${digits}`;
};

const applyContactLinks = (contact) => {
  if (!contact) {
    return;
  }

  const emailHref = contact.email ? `mailto:${contact.email}` : "";
  const carterHref = phoneToTel(contact.carterPhone);
  const johnHref = phoneToTel(contact.johnPhone);

  document.querySelectorAll("[data-email-link]").forEach((link) => {
    if (emailHref) {
      link.setAttribute("href", emailHref);
    }
  });

  setTextAll("[data-email-text]", contact.email);

  document.querySelectorAll("[data-carter-phone-link]").forEach((link) => {
    if (carterHref) {
      link.setAttribute("href", carterHref);
    }
  });

  setTextAll("[data-carter-phone-text]", contact.carterPhone);

  document.querySelectorAll("[data-john-phone-link]").forEach((link) => {
    if (johnHref) {
      link.setAttribute("href", johnHref);
    }
  });

  setTextAll("[data-john-phone-text]", contact.johnPhone);

  document.querySelectorAll("[data-instagram-link]").forEach((link) => {
    if (contact.instagramUrl) {
      link.setAttribute("href", contact.instagramUrl);
    }
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
  });

  setTextAll("[data-instagram-handle]", contact.instagramHandle);
  setTextAll("[data-instagram-follow]", `Follow ${contact.instagramHandle || "@elevated_ag"}`);
};

const applySeo = (seo, fallbackOgImage) => {
  if (!seo) {
    return;
  }

  if (seo.title) {
    document.title = seo.title;
  }

  const descriptionMeta = document.querySelector("#meta-description");
  const ogTitleMeta = document.querySelector("#og-title");
  const ogDescriptionMeta = document.querySelector("#og-description");
  const ogImageMeta = document.querySelector("#og-image");

  if (descriptionMeta && seo.description) {
    descriptionMeta.setAttribute("content", seo.description);
  }

  if (ogTitleMeta && seo.title) {
    ogTitleMeta.setAttribute("content", seo.title);
  }

  if (ogDescriptionMeta && seo.description) {
    ogDescriptionMeta.setAttribute("content", seo.description);
  }

  if (ogImageMeta) {
    ogImageMeta.setAttribute("content", seo.ogImage || fallbackOgImage || ogImageMeta.content);
  }
};

const applySchema = (content) => {
  const schemaScript = document.querySelector("#localbusiness-schema");
  if (!schemaScript) {
    return;
  }

  try {
    const schema = JSON.parse(schemaScript.textContent);
    const { seo, contact, gallery } = content;

    if (seo?.description) {
      schema.description = seo.description;
    }

    if (contact?.email) {
      schema.email = contact.email;
    }

    if (contact?.carterPhone) {
      schema.telephone = contact.carterPhone;
      if (schema.contactPoint?.[0]) {
        schema.contactPoint[0].telephone = contact.carterPhone;
        schema.contactPoint[0].email = contact.email;
      }
    }

    if (contact?.johnPhone && schema.contactPoint?.[1]) {
      schema.contactPoint[1].telephone = contact.johnPhone;
      schema.contactPoint[1].email = contact.email;
    }

    if (contact?.instagramUrl) {
      schema.sameAs = [contact.instagramUrl];
    }

    if (seo?.ogImage || gallery?.items?.[0]?.image) {
      schema.image = seo?.ogImage || gallery.items[0].image;
    }

    schemaScript.textContent = JSON.stringify(schema, null, 2);
  } catch (error) {
    console.warn("Elevated Ag schema update skipped:", error);
  }
};

const applyContent = (content) => {
  if (!content) {
    return;
  }

  applySeo(content.seo, content.gallery?.items?.[0]?.image);

  setText("#hero-eyebrow", content.hero?.eyebrow);
  setText("#hero-headline", content.hero?.headline);
  setText("#hero-subheadline", content.hero?.subheadline);
  setText("#hero-trust-line", content.hero?.trustLine);

  setText("#services-heading", content.services?.heading);
  setText("#services-intro", content.services?.intro);

  document.querySelectorAll("[data-service-index]").forEach((card) => {
    const item = content.services?.items?.[Number(card.dataset.serviceIndex)];
    if (!item) {
      return;
    }

    setImage(
      card.querySelector(".service-image"),
      item.image,
      `${item.title || "Elevated Ag service"} in the field`
    );
    setText(`[data-service-index="${card.dataset.serviceIndex}"] .service-title`, item.title);
    setText(
      `[data-service-index="${card.dataset.serviceIndex}"] .service-description`,
      item.description
    );
  });

  setText("#about-heading", content.about?.heading);
  document.querySelectorAll("[data-about-paragraph]").forEach((paragraph) => {
    const text = content.about?.paragraphs?.[Number(paragraph.dataset.aboutParagraph)];
    if (text) {
      paragraph.textContent = text;
    }
  });

  document.querySelectorAll("[data-gallery-index]").forEach((figure) => {
    const item = content.gallery?.items?.[Number(figure.dataset.galleryIndex)];
    if (!item) {
      return;
    }

    const image = figure.querySelector("img");
    const caption = figure.querySelector(".gallery-caption");

    setImage(image, item.image, item.caption || image?.alt);
    if (caption && item.caption) {
      caption.textContent = item.caption;
    }
  });

  document.querySelectorAll("[data-process-index]").forEach((card) => {
    const step = content.process?.steps?.[Number(card.dataset.processIndex)];
    if (!step) {
      return;
    }

    setText(`[data-process-index="${card.dataset.processIndex}"] .process-title`, step.title);
    setText(
      `[data-process-index="${card.dataset.processIndex}"] .process-description`,
      step.description
    );
  });

  setText("#service-area-copy", content.serviceArea?.copy);
  applyContactLinks(content.contact);
  applySchema(content);
};

const loadCmsContent = async () => {
  try {
    const response = await fetch("content/site.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Failed to load content: ${response.status}`);
    }

    const content = await response.json();
    applyContent(content);
  } catch (error) {
    console.warn("Elevated Ag is using fallback content because site.json could not be loaded.", error);
  }
};

loadCmsContent();

const getHeaderOffset = () => {
  if (!siteHeader) {
    return 24;
  }

  return siteHeader.getBoundingClientRect().height + 18;
};

const scrollToTarget = (target) => {
  if (!target) {
    return;
  }

  const targetTop = window.scrollY + target.getBoundingClientRect().top - getHeaderOffset();
  const behavior = prefersReducedMotion ? "auto" : "smooth";

  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior
  });
};

if (sectionJumpLinks.length) {
  sectionJumpLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) {
        return;
      }

      const target = document.querySelector(href);
      if (!target) {
        return;
      }

      event.preventDefault();
      scrollToTarget(target);

      if (window.location.hash) {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      }
    });
  });
}

const syncHeaderState = () => {
  if (!siteHeader) {
    return;
  }

  siteHeader.classList.toggle("is-scrolled", window.scrollY > 40);
};

syncHeaderState();
window.addEventListener("scroll", syncHeaderState, { passive: true });

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    document.body.classList.toggle("nav-open", isOpen);
  });

  navMenuLinks.forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    });
  });

  document.addEventListener("click", (event) => {
    if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    }
  });
}

if (trackedSections.length && navLinks.length) {
  const linkMap = new Map(
    Array.from(navLinks).map((link) => [link.getAttribute("href").slice(1), link])
  );

  const setActiveLink = (id) => {
    navLinks.forEach((link) => link.removeAttribute("aria-current"));
    const activeLink = linkMap.get(id);
    if (activeLink) {
      activeLink.setAttribute("aria-current", "page");
    }
  };

  const updateActiveSection = () => {
    const headerOffset = getHeaderOffset();
    const viewportProbe = window.scrollY + headerOffset + window.innerHeight * 0.26;
    let activeId = trackedSections[0]?.id || "home";

    trackedSections.forEach((section) => {
      const sectionTop = section.offsetTop;
      const sectionBottom = sectionTop + section.offsetHeight;

      if (viewportProbe >= sectionTop && viewportProbe < sectionBottom) {
        activeId = section.id;
      }
    });

    setActiveLink(activeId);
  };

  updateActiveSection();
  window.addEventListener("scroll", updateActiveSection, { passive: true });
  window.addEventListener("resize", updateActiveSection);
}

if (revealItems.length) {
  if (prefersReducedMotion) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "0px 0px -10% 0px",
        threshold: 0.16
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }
}

// Animated stat counters
const statNumbers = document.querySelectorAll(".stat-number[data-count]");

if (statNumbers.length && !prefersReducedMotion) {
  const animateCounter = (el, target, duration = 1200) => {
    const start = performance.now();
    const update = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) {
        window.requestAnimationFrame(update);
      }
    };
    window.requestAnimationFrame(update);
  };

  const counterObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = Number(el.dataset.count);
          if (!isNaN(target)) {
            animateCounter(el, target);
          }
          observer.unobserve(el);
        }
      });
    },
    { threshold: 0.5 }
  );

  statNumbers.forEach((el) => counterObserver.observe(el));
}

const initModelViewerFallback = ({
  card,
  model,
  fallback,
  fallbackMessage,
  timeoutMessage = "Interactive drone preview loading...",
  errorMessage = "Interactive drone preview is unavailable right now."
}) => {
  if (!card || !model || !fallback) {
    return;
  }
  let modelLoaded = false;
  let fallbackShown = false;

  const showFallback = (message) => {
    if (modelLoaded || fallbackShown) {
      return;
    }

    fallbackShown = true;
    card.classList.add("is-fallback");
    fallback.hidden = false;
    if (fallbackMessage) {
      fallbackMessage.textContent = message || timeoutMessage;
      fallbackMessage.hidden = false;
    }
  };

  if (prefersReducedMotion) {
    model.removeAttribute("auto-rotate");
  }

  model.addEventListener("error", () => {
    console.error("Drone GLB failed to load. Check /models/drone.glb path.");
    showFallback(errorMessage);
  });

  model.addEventListener("load", () => {
    modelLoaded = true;
    fallbackShown = false;
    fallback.hidden = true;
    card.classList.add("is-ready");
    card.classList.remove("is-fallback");
    if (fallbackMessage) {
      fallbackMessage.hidden = true;
      fallbackMessage.textContent = "";
    }
  });

  if (!window.customElements?.get("model-viewer")) {
    console.error("model-viewer component did not register. Check the model-viewer script import.");
    showFallback(errorMessage);
  }

  window.setTimeout(() => {
    showFallback(timeoutMessage);
  }, 4500);
};

initModelViewerFallback({
  card: heroModelCard,
  model: heroModel,
  fallback: heroModelFallback,
  fallbackMessage: heroModelFallbackMessage,
  timeoutMessage: "Interactive drone preview loading...",
  errorMessage: "Interactive drone preview is unavailable right now."
});

if (galleryTrack && gallerySlides.length) {
  let currentSlide = 0;
  const totalSlides = gallerySlides.length;
  let autoplayTimer = null;
  const autoplayDelay = 4800;

  const updateGallery = (index) => {
    currentSlide = (index + totalSlides) % totalSlides;

    if (galleryCount) {
      galleryCount.textContent = `${currentSlide + 1} / ${totalSlides}`;
    }

    gallerySlides.forEach((slide) => {
      const isActive = Number(slide.dataset.galleryIndex) === currentSlide;
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-hidden", String(!isActive));
    });

    galleryDots.forEach((dot) => {
      const isActive = Number(dot.dataset.galleryDot) === currentSlide;
      dot.classList.toggle("is-active", isActive);
      dot.setAttribute("aria-pressed", String(isActive));
    });
  };

  const stopAutoplay = () => {
    if (autoplayTimer) {
      window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  };

  const startAutoplay = () => {
    if (prefersReducedMotion || autoplayTimer) {
      return;
    }

    autoplayTimer = window.setInterval(() => {
      updateGallery(currentSlide + 1);
    }, autoplayDelay);
  };

  const goToSlide = (index) => {
    updateGallery(index);
    stopAutoplay();
    startAutoplay();
  };

  galleryPrev?.addEventListener("click", () => goToSlide(currentSlide - 1));
  galleryNext?.addEventListener("click", () => goToSlide(currentSlide + 1));

  galleryDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      goToSlide(Number(dot.dataset.galleryDot));
    });
  });

  if (galleryStage) {
    galleryStage.addEventListener("mouseenter", stopAutoplay);
    galleryStage.addEventListener("mouseleave", startAutoplay);

    galleryStage.addEventListener("focusin", stopAutoplay);
    galleryStage.addEventListener("focusout", (event) => {
      if (!galleryStage.contains(event.relatedTarget)) {
        startAutoplay();
      }
    });
  }

  galleryStage?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(currentSlide - 1);
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(currentSlide + 1);
    }
  });

  updateGallery(0);
  startAutoplay();
}

if (faqItems.length) {
  faqItems.forEach((item) => {
    const button = item.querySelector(".faq-question");
    if (!button) {
      return;
    }

    button.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");

      faqItems.forEach((faqItem) => {
        faqItem.classList.remove("is-open");
        const faqButton = faqItem.querySelector(".faq-question");
        if (faqButton) {
          faqButton.setAttribute("aria-expanded", "false");
        }
      });

      if (willOpen) {
        item.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
      }
    });
  });
}

if (quoteForm && submitButton) {
  const submitButtonLabel = submitButton.textContent;
  const defaultNote = quoteFormNote?.textContent ?? "";

  quoteForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    submitButton.disabled = true;
    submitButton.textContent = "Sending Request...";
    submitButton.setAttribute("aria-busy", "true");

    try {
      const response = await fetch(quoteForm.action, {
        method: "POST",
        body: new FormData(quoteForm),
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error("Form submission failed");
      }

      if (quoteFormNote) {
        quoteFormNote.textContent =
          "Thank you. Your quote request has been sent, and we’ll follow up as soon as possible.";
        quoteFormNote.classList.remove("is-error");
        quoteFormNote.classList.add("is-success");
      }
      quoteForm.reset();
      submitButton.textContent = "Request Sent";
    } catch (error) {
      if (quoteFormNote) {
        quoteFormNote.textContent =
          "Something went wrong sending your request. Please call or email us directly.";
        quoteFormNote.classList.remove("is-success");
        quoteFormNote.classList.add("is-error");
      }
      submitButton.disabled = false;
      submitButton.textContent = submitButtonLabel;
      submitButton.removeAttribute("aria-busy");
      return;
    }

    window.setTimeout(() => {
      submitButton.disabled = false;
      submitButton.textContent = submitButtonLabel;
      submitButton.removeAttribute("aria-busy");
      if (quoteFormNote) {
        quoteFormNote.textContent = defaultNote;
        quoteFormNote.classList.remove("is-success");
      }
    }, 8000);
  });
}
