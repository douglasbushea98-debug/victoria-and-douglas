import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Content is fully visible without JS; initial (hidden) states are set here only.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion) {
  gsap.registerPlugin(ScrollTrigger);

  // Hero entrance
  const heroItems = gsap.utils.toArray<HTMLElement>('[data-hero]');
  const heroFrame = document.querySelector<HTMLElement>('[data-hero-frame]');
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  if (heroFrame) {
    tl.from(heroFrame, { autoAlpha: 0, scale: 0.94, y: 20, duration: 1.4 }, 0);
  }
  tl.from(heroItems, { autoAlpha: 0, y: 24, duration: 1, stagger: 0.09 }, 0.2);

  // Slow, subtle parallax on the hero frame
  if (heroFrame) {
    gsap.to(heroFrame, {
      yPercent: -8,
      ease: 'none',
      scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  // Section reveals, staggered within each group
  gsap.utils.toArray<HTMLElement>('[data-reveal-group]').forEach((group) => {
    const items = group.querySelectorAll<HTMLElement>(':scope [data-reveal]');
    const nested = Array.from(items).filter((el) => el.closest('[data-reveal-group]') === group);
    if (!nested.length) return;
    gsap.set(nested, { autoAlpha: 0, y: 28 });
    ScrollTrigger.batch(nested, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.95, ease: 'power2.out', stagger: 0.12, overwrite: true }),
    });
  });

  // Stray reveals not inside a group
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el.closest('[data-reveal-group]')) return;
    gsap.from(el, {
      autoAlpha: 0,
      y: 24,
      duration: 0.9,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
}
