// Shrinks the menu links over the first 300px of scrolling.
// style.css sets how much (--by); this only sets --shrink, from 0 (top of the page) to 1.
const nav = document.querySelector("nav");
const distance = 300;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let now = 0, frame = 0;

const target = () => Math.min(Math.max(scrollY / distance, 0), 1);
const show = (value) => nav.style.setProperty("--shrink", (now = value).toFixed(4));

function step() {
  const gap = target() - now;
  const done = calm.matches || Math.abs(gap) < 0.002;
  show(done ? target() : now + gap * 0.12);
  frame = done ? 0 : requestAnimationFrame(step);
}

show(target());
addEventListener("scroll", () => (frame ||= requestAnimationFrame(step)), { passive: true });
