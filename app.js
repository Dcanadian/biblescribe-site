const THEME_KEY = 'biblescribe-site-theme';
const systemDarkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

function getTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function getSystemTheme() {
  return systemDarkQuery && systemDarkQuery.matches ? 'dark' : 'light';
}

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
}

function applyTheme(theme, persist = false) {
  document.documentElement.setAttribute('data-theme', theme);
  if (persist) {
    try {
      if (theme === getSystemTheme()) {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, theme);
      }
    } catch {}
  }

  const toggleBtn = document.querySelector('#theme-toggle');
  if (toggleBtn) {
    toggleBtn.innerHTML = theme === 'dark' ? SUN_SVG : MOON_SVG;
    toggleBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  document.querySelectorAll('img[data-light][data-dark]').forEach((img) => {
    img.src = theme === 'dark' ? img.dataset.dark : img.dataset.light;
  });

  if (typeof window.refreshDocFrames === 'function') {
    window.refreshDocFrames();
  }
}

applyTheme(getSavedTheme() || getSystemTheme(), false);

if (systemDarkQuery) {
  const onSystemChange = (event) => {
    if (!getSavedTheme()) {
      applyTheme(event.matches ? 'dark' : 'light', false);
    }
  };
  if (systemDarkQuery.addEventListener) {
    systemDarkQuery.addEventListener('change', onSystemChange);
  } else if (systemDarkQuery.addListener) {
    systemDarkQuery.addListener(onSystemChange);
  }
}

const toggleBtn = document.querySelector('#theme-toggle');
if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark', true);
  });
}

const strip = document.querySelector('#feature-strip');
const stripPrev = document.querySelector('#strip-prev');
const stripNext = document.querySelector('#strip-next');

if (strip) {
  function stepStrip(dir) {
    const card = strip.querySelector('.strip-card');
    const step = card ? card.offsetWidth + 24 : 500;
    strip.scrollBy({ left: dir * step });
  }

  stripPrev?.addEventListener('click', () => stepStrip(-1));
  stripNext?.addEventListener('click', () => stepStrip(1));
}

/* Screenshot Lightbox */
const dialog = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxTitle = document.querySelector('#lightbox-title');
const closeBtn = document.querySelector('#close-lightbox');

if (dialog && lightboxImage && lightboxTitle && closeBtn) {
  document.querySelectorAll('[data-image]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const img = trigger.querySelector('img');
      const theme = getTheme();
      const base = trigger.dataset.base;
      const src = base ? `assets/${base}-${theme}.webp` : `assets/${trigger.dataset.image}`;
      lightboxImage.src = src;
      lightboxImage.alt = img ? img.alt : trigger.dataset.title;
      lightboxTitle.textContent = trigger.dataset.title || 'BibleScribe';
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    });
  });

  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
  });
}

/* Docs Tutorial Video Player (real recorded animations + website-filling popover) */
const docCards = document.querySelectorAll('[data-video]');
const docPopover = document.querySelector('#doc-popover');
const docPopoverVideo = document.querySelector('#doc-popover-video');
const docPopoverTitle = document.querySelector('#doc-popover-title');
const docPopoverText = document.querySelector('#doc-popover-text');
const docPopoverClose = document.querySelector('#close-doc-popover');

if (docCards.length > 0) {
  const players = [];

  function videoSrc(name) {
    return `assets/tutorial-videos/${name}-${getTheme()}.mp4?v=25`;
  }

  function posterSrc(name) {
    return `assets/tutorial-videos/${name}-${getTheme()}.webp?v=25`;
  }

  docCards.forEach((card) => {
    const name = card.dataset.video;
    const video = card.querySelector('.doc-video');
    const playBtn = card.querySelector('.doc-play-overlay');
    const expandBtn = card.querySelector('.doc-expand-btn');
    const titleEl = card.querySelector('h2');
    const textEl = card.querySelector('p');

    function syncTheme() {
      const wasPlaying = !video.paused;
      const t = video.currentTime;
      const nextSrc = videoSrc(name);
      video.poster = posterSrc(name);
      if (video.getAttribute('src') !== nextSrc) {
        video.src = nextSrc;
        if (wasPlaying) {
          video.addEventListener('loadedmetadata', () => {
            video.currentTime = Math.min(t, video.duration || t);
            video.play().catch(() => {});
          }, { once: true });
        } else {
          video.load();
        }
      }
    }

    function playVideo() {
      card.classList.add('is-playing');
      video.play().catch(() => {});
    }

    function pauseVideo() {
      video.pause();
      card.classList.remove('is-playing');
    }

    if (playBtn) {
      playBtn.addEventListener('click', () => (video.paused ? playVideo() : pauseVideo()));
    }

    if (video) {
      video.addEventListener('click', () => {
        if (video.paused) playVideo();
        else pauseVideo();
      });
      video.addEventListener('ended', () => {
        card.classList.remove('is-playing');
        video.load();
      });
    }

    if (expandBtn && docPopover && docPopoverVideo) {
      expandBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const t = video.currentTime;
        video.pause();
        if (docPopoverTitle && titleEl) docPopoverTitle.textContent = titleEl.textContent;
        if (docPopoverText && textEl) docPopoverText.textContent = textEl.textContent;
        docPopoverVideo.src = videoSrc(name);
        docPopoverVideo.addEventListener('loadedmetadata', () => {
          docPopoverVideo.currentTime = Math.min(t, docPopoverVideo.duration || t);
          docPopoverVideo.play().catch(() => {});
        }, { once: true });
        docPopover.showModal();
        document.body.style.overflow = 'hidden';
      });
    }

    syncTheme();
    players.push({ syncTheme });
  });

  if (docPopover && docPopoverClose && docPopoverVideo) {
    docPopoverClose.addEventListener('click', () => docPopover.close());
    docPopover.addEventListener('click', (event) => {
      if (event.target === docPopover) docPopover.close();
    });
    docPopover.addEventListener('close', () => {
      docPopoverVideo.pause();
      document.body.style.overflow = '';
    });
  }

  window.refreshDocFrames = () => {
    players.forEach((p) => p.syncTheme());
  };
}
