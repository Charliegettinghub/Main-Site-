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

  // Where we're headed, so quick clicks count even while still scrolling.
  let target = 0;

  function goToSlide(index) {
    target = index;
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

  prevBtn.addEventListener("click", () => goToSlide(Math.max(0, target - 1)));
  nextBtn.addEventListener("click", () =>
    goToSlide(Math.min(slides.length - 1, target + 1))
  );

  // Prints: clicking or tapping the photo itself moves to the next one.
  if (carousel.hasAttribute("data-click-next")) {
    track.addEventListener("click", () => goToSlide((target + 1) % slides.length));
  }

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
      settleTimeout = setTimeout(() => {
        target = currentIndex();
        applyAspect(target);
      }, 120);
    },
    { passive: true }
  );
});

// Print videos play only while they're the slide on screen
if ("IntersectionObserver" in window && !prefersReducedMotionForCarousel) {
  const videoObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) target.play().catch(() => {});
        else target.pause();
      }),
    { threshold: 0.5 }
  );
  document.querySelectorAll("video.print-carousel__slide").forEach((v) => videoObserver.observe(v));
}

// Shop: drag to compare the backdrop with and without crowns
document.querySelectorAll("[data-compare]").forEach((compare) => {
  const range = compare.querySelector("input[type=range]");
  const update = () => compare.style.setProperty("--pos", `${range.value}%`);
  range.addEventListener("input", update);
  update();
});

// Shop: "see more" popup with extra crown before/afters
const crownsBtn = document.getElementById("crownsMoreBtn");
const crownsBox = document.getElementById("crownsLightbox");
if (crownsBtn && crownsBox) {
  function closeCrowns() {
    crownsBox.hidden = true;
    document.body.style.overflow = "";
    crownsBtn.focus();
  }

  crownsBtn.addEventListener("click", () => {
    crownsBox.hidden = false;
    document.body.style.overflow = "hidden";
    crownsBox.querySelector(".lightbox__close").focus();
  });
  crownsBox.querySelectorAll("[data-crowns-close]").forEach((el) => {
    el.addEventListener("click", closeCrowns);
  });
  document.addEventListener("keydown", (e) => {
    if (!crownsBox.hidden && e.key === "Escape") closeCrowns();
  });
}
