const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = document.querySelectorAll('.site-nav a[href^="#"]');
const quoteForm = document.querySelector("#quote-form");
const formNote = document.querySelector("#form-note");
const trackedSections = document.querySelectorAll('section[id]');

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", (event) => {
    if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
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

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleSection = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (visibleSection) {
        setActiveLink(visibleSection.target.id);
      }
    },
    {
      rootMargin: "-20% 0px -55% 0px",
      threshold: [0.15, 0.35, 0.55]
    }
  );

  trackedSections.forEach((section) => observer.observe(section));
  setActiveLink("home");
}

if (quoteForm && formNote) {
  quoteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    formNote.textContent =
      "This form is currently a design-ready placeholder. Connect it to Formspree, Netlify Forms, or your preferred backend before publishing live.";
  });
}
