(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');

  // 1. Staggered section reveal (respects prefers-reduced-motion)
  const revealItems = document.querySelectorAll('.reveal');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    revealItems.forEach((el, index) => {
      el.style.transitionDelay = `${Math.min(index * 70, 280)}ms`;
      observer.observe(el);
    });
  }

  // 2. Typewriter tagline animation (respects prefers-reduced-motion)
  const typewriterEl = document.getElementById('typewriter-text');
  if (typewriterEl && !prefersReducedMotion) {
    const fullText = typewriterEl.dataset.fullText || typewriterEl.textContent || '';
    typewriterEl.textContent = '';
    let charIndex = 0;

    const step = () => {
      if (charIndex < fullText.length) {
        charIndex += 1;
        typewriterEl.textContent = fullText.slice(0, charIndex);
        window.setTimeout(step, 42);
      }
    };

    window.setTimeout(step, 220);
  }

  // 3. Interactive social buttons with live status feedback
  const statusEl = document.getElementById('social-status');
  const discordBtn = document.getElementById('discord-btn');
  const youtubeBtn = document.getElementById('youtube-btn');
  let statusTimer = null;

  function showStatus(message) {
    if (!statusEl) return;
    statusEl.textContent = message;
    if (statusTimer) window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      statusEl.textContent = '';
    }, 3200);
  }

  if (discordBtn) {
    discordBtn.addEventListener('click', async () => {
      const handle = discordBtn.dataset.handle || 'lobothexile';
      try {
        await navigator.clipboard.writeText(handle);
        showStatus(`Copied Discord handle: ${handle}`);
      } catch {
        showStatus(`Discord handle: ${handle}`);
      }
    });
  }

  if (youtubeBtn) {
    youtubeBtn.addEventListener('click', () => {
      showStatus('YouTube channel link coming soon (@lobothexile)');
    });
  }
})();
