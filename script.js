const siteHeader = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = document.querySelectorAll('.site-nav a[href^="#"]');
const trackedSections = document.querySelectorAll("section[id]");
const revealItems = document.querySelectorAll(".reveal");
const quoteForm = document.querySelector("#quote-form");
const quoteFormNote = document.querySelector("#form-note");
const submitButton = quoteForm?.querySelector('button[type="submit"]');
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

window.requestAnimationFrame(() => {
  document.body.classList.add("page-loaded");
});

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

  navLinks.forEach((link) => {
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

  const activeSectionObserver = new IntersectionObserver(
    (entries) => {
      const visibleSection = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (visibleSection) {
        setActiveLink(visibleSection.target.id);
      }
    },
    {
      rootMargin: "-22% 0px -52% 0px",
      threshold: [0.15, 0.35, 0.55]
    }
  );

  trackedSections.forEach((section) => activeSectionObserver.observe(section));
  setActiveLink("home");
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

if (quoteForm && submitButton) {
  const submitButtonLabel = submitButton.textContent;
  const submitted = new URLSearchParams(window.location.search).get("submitted");

  if (submitted === "true" && quoteFormNote) {
    quoteFormNote.textContent =
      "Thank you. Your quote request has been sent, and we’ll follow up as soon as possible.";
    quoteFormNote.classList.add("is-success");
    quoteForm.reset();
  }

  quoteForm.addEventListener("submit", () => {
    submitButton.disabled = true;
    submitButton.textContent = "Sending Request...";
    submitButton.setAttribute("aria-busy", "true");

    window.setTimeout(() => {
      submitButton.disabled = false;
      submitButton.textContent = submitButtonLabel;
      submitButton.removeAttribute("aria-busy");
    }, 6000);
  });
}
