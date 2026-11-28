(function () {
  const CANONICAL_HOST = 'tzm.buyhappygo.com';
  const LEGACY_HOSTS = new Set(['yeafa70.github.io', 'www.tzm.buyhappygo.com', 'tzm.family', 'www.tzm.family']);

  if (LEGACY_HOSTS.has(window.location.hostname)) {
    const cleanPath = (window.location.pathname || '/').replace(/^\/tzm\.family(?=\/|$)/i, '') || '/';
    window.location.replace(`https://${CANONICAL_HOST}${cleanPath}${window.location.search || ''}${window.location.hash || ''}`);
    return;
  }

  const track = (eventName, params = {}) => {
    if (typeof window.gtag !== 'function') return;
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
    );
    window.gtag('event', eventName, {
      page_path: window.location.pathname,
      ...cleanParams
    });
  };
  window.tzmTrack = track;

  const classifyLink = url => {
    if (!url) return 'button';
    const lower = url.toLowerCase();
    if (lower.includes('lin.ee/ouir6gv')) return 'official_line';
    if (lower.includes('lin.ee') || lower.includes('line.me')) return 'shop_line';
    if (lower.includes('facebook.com') || lower.includes('buyhappy.work/b2ceo')) return 'facebook';
    if (lower.includes('tiktok.com') || lower.includes('buyhappy.work/jmmdj')) return 'tiktok';
    if (lower.includes('buyhappy.work/ez17p')) return 'merchant_form';
    if (lower.includes('instagram.com')) return 'instagram';
    if (lower.includes('google.com/maps') || lower.includes('maps.app.goo.gl')) return 'map';
    if (lower.startsWith('mailto:')) return 'email';
    if (lower.startsWith('tel:')) return 'phone';
    if (/^https?:\/\//i.test(url) && !url.includes(window.location.hostname)) return 'external';
    return 'internal';
  };

  // Mobile navigation with aria-expanded + Escape & outside-click handling
  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');
  if (menuBtn && navLinks) {
    const setMenuOpen = isOpen => {
      navLinks.classList.toggle('open', isOpen);
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    };
    menuBtn.addEventListener('click', () => {
      setMenuOpen(!navLinks.classList.contains('open'));
    });
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && navLinks.classList.contains('open')) {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('click', event => {
      if (
        navLinks.classList.contains('open') &&
        !navLinks.contains(event.target) &&
        !menuBtn.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  // Footer dynamic year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Optional return-URL tracking if Google Form confirmation links back to merchant.html?submitted=1
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('submitted') === '1') {
    track('merchant_form_submit', {
      form_type: urlParams.get('type') || 'new_application',
      source: 'form_return_link'
    });
    if (window.history && typeof window.history.replaceState === 'function') {
      urlParams.delete('submitted');
      urlParams.delete('type');
      const cleanSearch = urlParams.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`);
    }
  }

  // Scroll-aware Back-to-top button
  const backtopButtons = document.querySelectorAll('[data-backtop]');
  if (backtopButtons.length) {
    const syncBacktop = () => {
      const shouldShow = window.scrollY > 320;
      backtopButtons.forEach(btn => {
        btn.hidden = !shouldShow;
      });
    };
    syncBacktop();
    window.addEventListener('scroll', syncBacktop, { passive: true });
    backtopButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      });
    });
  }

  // Lite YouTube Facade loader
  document.querySelectorAll('.yt-lite[data-yt-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const videoId = btn.dataset.ytId;
      const videoTitle = btn.dataset.ytTitle || '頭竹苗福利社介紹短片';
      const section = btn.dataset.ytSection || 'video';
      if (!videoId) return;

      track('video_play', {
        video_id: videoId,
        video_title: videoTitle,
        section
      });

      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1`;
      iframe.title = videoTitle;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      btn.replaceWith(iframe);
    });
  });

  // Fallback for <dialog closedby="any"> in browsers lacking native closedBy support (e.g., Safari)
  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    document.querySelectorAll('dialog[closedby="any"]').forEach(dialog => {
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isDialogContent =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isDialogContent) dialog.close();
      });
    });
  }

  // Reset dialog returnValue on close to prevent stale values
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
  });

  // Delegated GA4 link & CTA click tracking
  document.addEventListener('click', event => {
    const target = event.target.closest('a, button');
    if (!target) return;

    // Skip pure UI chrome controls that aren't navigational/business actions
    if (
      target.id === 'menuBtn' ||
      target.id === 'modalClose' ||
      target.id === 'resetBtn' ||
      target.id === 'resyncShopsBtn' ||
      target.hasAttribute('data-backtop') ||
      target.classList.contains('chip') ||
      target.classList.contains('yt-lite') ||
      target.dataset.shopAction
    ) {
      return;
    }

    const href = target.getAttribute('href') || '';
    const text = (target.textContent || target.getAttribute('aria-label') || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 80);

    const customEvent = target.dataset.gaEvent;
    if (customEvent) {
      track(customEvent, {
        category: target.dataset.gaCategory,
        cta_text: target.dataset.gaCta || text,
        link_url: target.href || href,
        section: target.dataset.gaSection,
        shop_name: target.dataset.gaShopName,
        shop_id: target.dataset.gaShopId
      });
    }

    if (!href) return;
    const linkType = classifyLink(href);
    const eventName =
      linkType === 'official_line'
        ? 'line_click'
        : linkType === 'shop_line'
          ? 'shop_line_click'
          : linkType === 'map'
            ? 'map_click'
            : linkType === 'phone'
              ? 'phone_click'
              : linkType === 'merchant_form'
                ? 'merchant_form_click'
                : 'site_click';

    track(eventName, {
      link_text: text || target.id || 'link',
      link_url: href,
      link_type: linkType,
      section: target.dataset.gaSection || ''
    });
  });
})();
