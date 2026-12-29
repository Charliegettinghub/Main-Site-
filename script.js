// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Scroll-reveal (also fires immediately for hero content already in view)
const revealEls = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// Cursor-follow grid spotlight (skipped for touch / reduced motion)
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

if (!prefersReducedMotion && hasFinePointer) {
  const root = document.documentElement;
  let raf = null;

  window.addEventListener("mousemove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
      raf = null;
    });
  });
}

// Nav background intensifies after scrolling past hero
const nav = document.getElementById("nav");
window.addEventListener(
  "scroll",
  () => {
    nav.classList.toggle("nav--scrolled", window.scrollY > 80);
  },
  { passive: true }
);

// Prints library: tap a tile to open that project in the viewer
const printViewer = document.getElementById("printViewer");
if (printViewer) {
  const mediaEl = printViewer.querySelector(".print-viewer__media");
  const titleEl = printViewer.querySelector(".print-viewer__title");
  const bodyEl = printViewer.querySelector(".print-viewer__body");
  let slides = [];
  let dots = [];
  let index = 0;
  let lastFocused = null;

  function showSlide(i) {
    if (!slides.length) return;
    index = (i + slides.length) % slides.length;
    slides.forEach((slide, s) => {
      const active = s === index;
      slide.hidden = !active;
      if (slide.tagName === "VIDEO") active ? slide.play() : slide.pause();
    });
    dots.forEach((dot, d) => {
      dot.classList.toggle("is-active", d === index);
      dot.setAttribute("aria-selected", d === index);
    });
  }

  function buildMedia(detail) {
    mediaEl.innerHTML = "";
    slides = [];
    dots = [];

    // A before/after comparison leads as its own slide, ahead of any photos.
    const compare = detail.querySelector(".print-compare");
    const items = [
      ...(compare ? [compare] : []),
      ...detail.querySelectorAll(".print-item__media > li > *"),
    ];
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "print-viewer__empty";
      empty.textContent = "Photos coming soon";
      mediaEl.appendChild(empty);
      return;
    }

    const stage = document.createElement("div");
    stage.className = "print-viewer__stage";
    items.forEach((item) => {
      const slide = item.cloneNode(true);
      slide.classList.add("print-viewer__slide");
      stage.appendChild(slide);
      slides.push(slide);
    });
    mediaEl.appendChild(stage);

    if (slides.length > 1) {
      [["prev", "‹", "Previous photo", -1], ["next", "›", "Next photo", 1]].forEach(
        ([dir, label, aria, step]) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `lightbox__arrow lightbox__arrow--${dir}`;
          btn.setAttribute("aria-label", aria);
          btn.textContent = label;
          btn.addEventListener("click", () => showSlide(index + step));
          stage.appendChild(btn);
        }
      );

      const dotsEl = document.createElement("div");
      dotsEl.className = "lightbox__dots print-viewer__dots";
      dotsEl.setAttribute("role", "tablist");
      dotsEl.setAttribute("aria-label", "Photo navigation");
      dots = slides.map((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "lightbox__dot";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", `Photo ${i + 1} of ${slides.length}`);
        dot.addEventListener("click", () => showSlide(i));
        dotsEl.appendChild(dot);
        return dot;
      });
      mediaEl.appendChild(dotsEl);
    }

    showSlide(0);
  }

  function openViewer(item) {
    lastFocused = document.activeElement;
    const detail = item.querySelector(".print-item__detail");
    titleEl.textContent = item.querySelector(".print-tile__title").textContent;
    bodyEl.innerHTML = "";
    detail.querySelectorAll(":scope > p").forEach((p) => bodyEl.appendChild(p.cloneNode(true)));
    buildMedia(detail);
    printViewer.hidden = false;
    document.body.style.overflow = "hidden";
    printViewer.querySelector(".print-viewer__close").focus();
  }

  function closeViewer() {
    printViewer.hidden = true;
    mediaEl.innerHTML = "";
    slides = [];
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
  }

  document.querySelectorAll(".print-item").forEach((item) => {
    item.querySelector(".print-tile").addEventListener("click", () => openViewer(item));
  });

  printViewer.querySelectorAll("[data-viewer-close]").forEach((el) => {
    el.addEventListener("click", closeViewer);
  });

  document.addEventListener("keydown", (e) => {
    if (printViewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowLeft") showSlide(index - 1);
    if (e.key === "ArrowRight") showSlide(index + 1);
  });
}

// Centerpieces example gallery (lightbox)
const galleryBtn = document.getElementById("centerpiecesGalleryBtn");
const lightbox = document.getElementById("centerpiecesLightbox");
if (galleryBtn && lightbox) {
  const photos = Array.from(
    document.querySelectorAll("#centerpiecesPhotos img")
  ).map((img) => ({ src: img.src, alt: img.alt }));

  const stage = lightbox.querySelector(".lightbox__stage");
  const imgEl = lightbox.querySelector(".lightbox__img");
  const prevBtn = lightbox.querySelector(".lightbox__arrow--prev");
  const nextBtn = lightbox.querySelector(".lightbox__arrow--next");
  const dotsContainer = lightbox.querySelector(".lightbox__dots");
  let index = 0;
  let lastFocused = null;

  const dots = photos.map((_, i) => {
    const dot = document.createElement("button");
    dot.className = "lightbox__dot";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `Photo ${i + 1} of ${photos.length}`);
    dot.addEventListener("click", () => showPhoto(i));
    dotsContainer.appendChild(dot);
    return dot;
  });

  if (photos.length < 2) {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
    dotsContainer.hidden = true;
  }

  function showPhoto(i) {
    index = (i + photos.length) % photos.length;
    imgEl.src = photos[index].src;
    imgEl.alt = photos[index].alt;
    dots.forEach((dot, d) => {
      dot.classList.toggle("is-active", d === index);
      dot.setAttribute("aria-selected", d === index);
    });
  }

  function openLightbox() {
    lastFocused = document.activeElement;
    showPhoto(0);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightbox.querySelector(".lightbox__close").focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
  }

  galleryBtn.addEventListener("click", openLightbox);
  prevBtn.addEventListener("click", () => showPhoto(index - 1));
  nextBtn.addEventListener("click", () => showPhoto(index + 1));

  lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
    el.addEventListener("click", closeLightbox);
  });

  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showPhoto(index - 1);
    if (e.key === "ArrowRight") showPhoto(index + 1);
  });
}

// Print card photo carousels (Instagram-style swipe/dots/arrows)
const prefersReducedMotionForCarousel = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

document.querySelectorAll(".print-carousel").forEach((carousel) => {
  const track = carousel.querySelector(".print-carousel__track");
  const slides = Array.from(track.querySelectorAll(".print-carousel__slide"));
  const prevBtn = carousel.querySelector(".print-carousel__arrow--prev");
  const nextBtn = carousel.querySelector(".print-carousel__arrow--next");
  const dotsContainer = carousel.querySelector(".print-carousel__dots");

  if (slides.length < 2) {
    // One photo: no arrows or dots, just size the box to the photo.
    if (slides[0] && slides[0].dataset.aspect) carousel.style.aspectRatio = slides[0].dataset.aspect;
    [prevBtn, nextBtn, dotsContainer].forEach((el) => el && (el.hidden = true));
    return;
  }

  track.tabIndex = 0;

  function scrollBehavior() {
    return prefersReducedMotionForCarousel ? "auto" : "smooth";
  }

  function currentIndex() {
    return Math.round(track.scrollLeft / track.clientWidth);
  }

  function setActiveDot(index) {
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
      dot.setAttribute("aria-selected", i === index);
    });
  }

  // Slides with a data-aspect hint (e.g. the Achievements feature card) resize
  // the carousel box to match each photo's own shape, so no letterboxing shows.
  function applyAspect(index) {
    const ratio = slides[index].dataset.aspect;
    if (ratio) carousel.style.aspectRatio = ratio;
  }
  applyAspect(0);

  function goToSlide(index) {
    track.scrollTo({ left: track.clientWidth * index, behavior: scrollBehavior() });
    applyAspect(index);
  }

  const dots = slides.map((_, index) => {
    const dot = document.createElement("button");
    dot.className = "print-carousel__dot";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-selected", index === 0);
    dot.setAttribute("aria-label", `Photo ${index + 1} of ${slides.length}`);
    dot.addEventListener("click", () => goToSlide(index));
    dotsContainer.appendChild(dot);
    return dot;
  });
  dots[0].classList.add("is-active");

  prevBtn.addEventListener("click", () => goToSlide(Math.max(0, currentIndex() - 1)));
  nextBtn.addEventListener("click", () =>
    goToSlide(Math.min(slides.length - 1, currentIndex() + 1))
  );

  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") goToSlide(Math.max(0, currentIndex() - 1));
    if (e.key === "ArrowRight") goToSlide(Math.min(slides.length - 1, currentIndex() + 1));
  });

  let scrollRaf = null;
  let settleTimeout = null;
  track.addEventListener(
    "scroll",
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        setActiveDot(currentIndex());
        scrollRaf = null;
      });

      // Only resize the box once the swipe/scroll has settled — resizing
      // mid-drag (based on a still-changing rounded index) clips the photo
      // being dragged into view.
      clearTimeout(settleTimeout);
      settleTimeout = setTimeout(() => applyAspect(currentIndex()), 120);
    },
    { passive: true }
  );
});

// Shop: drag to compare the backdrop with and without crowns
document.querySelectorAll("[data-compare]").forEach((compare) => {
  const range = compare.querySelector("input[type=range]");
  const update = () => compare.style.setProperty("--pos", `${range.value}%`);
  range.addEventListener("input", update);
  update();
});

// Shop: "see more" popup with extra crown comparisons
const crownsBtn = document.getElementById("crownsMoreBtn");
const crownsBox = document.getElementById("crownsLightbox");
if (crownsBtn && crownsBox) {
  const examples = Array.from(crownsBox.querySelectorAll("[data-compare]"));
  const dotsEl = crownsBox.querySelector(".lightbox__dots");
  let index = 0;

  const dots = examples.map((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "lightbox__dot";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `Example ${i + 1} of ${examples.length}`);
    dot.addEventListener("click", () => show(i));
    dotsEl.appendChild(dot);
    return dot;
  });

  function show(i) {
    index = (i + examples.length) % examples.length;
    examples.forEach((el, e) => (el.hidden = e !== index));
    dots.forEach((dot, d) => {
      dot.classList.toggle("is-active", d === index);
      dot.setAttribute("aria-selected", d === index);
    });
  }

  function close() {
    crownsBox.hidden = true;
    document.body.style.overflow = "";
    crownsBtn.focus();
  }

  crownsBtn.addEventListener("click", () => {
    show(0);
    crownsBox.hidden = false;
    document.body.style.overflow = "hidden";
    crownsBox.querySelector(".lightbox__close").focus();
  });
  crownsBox.querySelectorAll("[data-crowns-step]").forEach((btn) => {
    btn.addEventListener("click", () => show(index + Number(btn.dataset.crownsStep)));
  });
  crownsBox.querySelectorAll("[data-crowns-close]").forEach((el) => {
    el.addEventListener("click", close);
  });
  // Left/right stay with the comparison slider, so only Escape is handled here.
  document.addEventListener("keydown", (e) => {
    if (!crownsBox.hidden && e.key === "Escape") close();
  });
}
