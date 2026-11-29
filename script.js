(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !root.classList.contains('intro-anim')) {
    root.classList.remove('intro-anim');
    return;
  }

  const heroIdentity = document.getElementById('hero-identity');
  if (heroIdentity) {
    const rect = heroIdentity.getBoundingClientRect();
    const dx = Math.round(window.innerWidth / 2 - (rect.left + rect.width / 2));
    const dy = Math.round(window.innerHeight / 2 - (rect.top + rect.height / 2));
    root.style.setProperty('--intro-dx', `${dx}px`);
    root.style.setProperty('--intro-dy', `${Math.max(0, dy)}px`);
  }

  const typewriterEl = document.getElementById('typewriter-text');
  const fullTagline = typewriterEl ? (typewriterEl.dataset.fullText || typewriterEl.textContent || '') : '';
  if (typewriterEl) {
    typewriterEl.textContent = '';
  }

  function startTypewriter() {
    if (!typewriterEl || !fullTagline) return;
    let idx = 0;
    const step = () => {
      if (idx < fullTagline.length) {
        idx += 1;
        typewriterEl.textContent = fullTagline.slice(0, idx);
        window.setTimeout(step, 34);
      }
    };
    step();
  }

  function observeStaggerItems() {
    const items = document.querySelectorAll('.stagger-item');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05 }
    );

    items.forEach((el) => observer.observe(el));
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      // Stage 1: Avatar + "its me its lobo" fade & scale in dead-center
      root.classList.add('intro-stage-1');

      // Stage 2: Lockup glides smoothly to top-left hero position
      window.setTimeout(() => {
        root.classList.add('intro-stage-2');
      }, 720);

      // Stage 3: Card surface, bio, typewriter, wavy divider, stack, and projects reveal bottom-up
      window.setTimeout(() => {
        root.classList.add('intro-stage-3');
        observeStaggerItems();

        const heroMeta = document.querySelector('.hero-meta');
        if (!heroMeta) {
          window.setTimeout(startTypewriter, 500);
          return;
        }
        let started = false;
        const triggerTypewriter = () => {
          if (started) return;
          started = true;
          window.setTimeout(startTypewriter, 500);
        };
        heroMeta.addEventListener('transitionend', (e) => {
          if (e.target === heroMeta && e.propertyName === 'opacity') {
            triggerTypewriter();
          }
        });
        window.setTimeout(triggerTypewriter, 750);
      }, 1080);

      // Release will-change after choreography settles
      window.setTimeout(() => {
        root.classList.add('intro-done');
        try {
          sessionStorage.setItem('whoami_intro_seen', '1');
        } catch (e) {}
      }, 2200);
    });
  });
})();

(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    const href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    e.preventDefault();
    document.body.classList.add('is-leaving');
    window.setTimeout(() => {
      window.location.href = link.href;
    }, 280);
  });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.body.classList.remove('is-leaving');
  });
})();
