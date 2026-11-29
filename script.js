(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !root.classList.contains('intro-anim')) {
    root.classList.remove('intro-anim');
    return;
  }

  const heroTitle = document.getElementById('hero-title');
  if (heroTitle) {
    const rect = heroTitle.getBoundingClientRect();
    const dy = Math.round(window.innerHeight / 2 - (rect.top + rect.height / 2));
    root.style.setProperty('--intro-dy', `${Math.max(0, dy)}px`);
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      // Stage 1: Fade in centered
      root.classList.add('intro-stage-1');

      // Stage 2: Smoothly glide up to top hero position
      window.setTimeout(() => {
        root.classList.add('intro-stage-2');
      }, 700);

      // Stage 3: Bottom-up staggered reveal of profile, stack, and projects
      window.setTimeout(() => {
        root.classList.add('intro-stage-3');
      }, 1050);

      // Clean up will-change after choreography settles
      window.setTimeout(() => {
        root.classList.add('intro-done');
      }, 2000);
    });
  });
})();
