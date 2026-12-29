// VELO X Landing Page Interactions
// Implements responsive popover nav measurement, WCAG focusgroup/until-found tabs,
// active-section navigation tracking, and compositor-friendly scroll reveals.

if (window.location.protocol !== 'file:') {
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  if (!Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
    import('https://unpkg.com/@microsoft/focusgroup-polyfill@latest/dist/focusgroup-polyfill.min.js')
      .then((m) => m.polyfill?.())
      .catch(() => {});
  }
}

// 0. Resolve "Launch Workspace" links across Vite dev (/landing/index.html), standalone landing (:4174), and file://
document.querySelectorAll('[data-launch-workspace]').forEach((link) => {
  if (window.location.protocol === 'file:') {
    link.setAttribute('href', '../index.html');
  } else if (window.location.port === '4174') {
    link.setAttribute('href', `${window.location.protocol}//${window.location.hostname}:5173/`);
  } else {
    link.setAttribute('href', '/');
  }
});

// 1. Responsive Site Header (inline desktop vs native popover mobile)
const header = document.getElementById('site-header');
const headerInner = header?.querySelector('.header-inner');
const menu = document.getElementById('site-menu');
let wasWide = null;

function syncNavigationLayout() {
  if (!header || !headerInner || !menu) return;

  const wasOpen = menu.matches(':popover-open');
  header.classList.add('is-measuring');
  header.classList.add('is-wide');
  const fits = headerInner.scrollWidth <= headerInner.clientWidth;

  if (fits) {
    menu.removeAttribute('popover');
    header.classList.add('is-wide');
  } else {
    header.classList.remove('is-wide');
    menu.setAttribute('popover', 'auto');
    if (wasOpen && !menu.matches(':popover-open')) {
      try { menu.showPopover(); } catch {}
    }
  }

  wasWide = fits;
  requestAnimationFrame(() => {
    header.classList.remove('is-measuring');
  });
}

if (header && headerInner && menu) {
  const ro = new ResizeObserver((entries) => {
    const width = entries[0]?.contentRect?.width || header.clientWidth;
    if (wasWide === false && width <= header.dataset.lastWidth) {
      header.dataset.lastWidth = String(width);
      return;
    }
    header.dataset.lastWidth = String(width);
    syncNavigationLayout();
  });
  ro.observe(header);
  ro.observe(menu);
  syncNavigationLayout();

  // Close mobile popover when tapping any section anchor link
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a') && menu.hasAttribute('popover') && menu.matches(':popover-open')) {
      try { menu.hidePopover(); } catch {}
    }
  });
}

// 2. Active Section Highlighting (`aria-current="page"`)
const navLinks = [...document.querySelectorAll('.nav-link')];
const sections = navLinks
  .map((a) => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);

if (sections.length > 0) {
  const secObserver = new IntersectionObserver(
    (entries) => {
      if (window.scrollY < 160) {
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        return;
      }
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible.length === 0) return;
      const activeId = `#${visible[0].target.id}`;
      navLinks.forEach((a) => {
        if (a.getAttribute('href') === activeId) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    },
    { rootMargin: '-25% 0px -55% 0px', threshold: [0.15, 0.5] }
  );
  sections.forEach((sec) => secObserver.observe(sec));
  window.addEventListener('scroll', () => {
    if (window.scrollY < 160) navLinks.forEach((a) => a.removeAttribute('aria-current'));
  }, { passive: true });
}

// 3. Interactive Product Tour Tabs (`aria-selected`, keyboard arrows, `hidden="until-found"`)
const tablist = document.querySelector('.tour-tablist');
const tabs = [...document.querySelectorAll('.tour-tab')];
const panels = [...document.querySelectorAll('.tour-panel')];

function selectTourTab(nextTab, { focus = false } = {}) {
  if (!nextTab) return;
  const targetId = nextTab.id;
  tabs.forEach((t) => {
    const active = t === nextTab;
    t.setAttribute('aria-selected', String(active));
    t.toggleAttribute('focusgroupstart', active);
  });
  panels.forEach((p) => {
    const match = p.getAttribute('aria-labelledby') === targetId;
    if (match) {
      p.removeAttribute('hidden');
      p.setAttribute('tabindex', '0');
    } else {
      p.setAttribute('hidden', 'until-found');
      p.removeAttribute('tabindex');
    }
  });
  nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
  if (focus) nextTab.focus();
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => selectTourTab(tab));
  tab.addEventListener('keydown', (e) => {
    const idx = tabs.indexOf(tab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectTourTab(tabs[(idx + 1) % tabs.length], { focus: true });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectTourTab(tabs[(idx - 1 + tabs.length) % tabs.length], { focus: true });
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectTourTab(tabs[0], { focus: true });
    } else if (e.key === 'End') {
      e.preventDefault();
      selectTourTab(tabs[tabs.length - 1], { focus: true });
    }
  });
});

// Sync selection if browser find-in-page opens a hidden="until-found" tab panel
panels.forEach((panel) => {
  panel.addEventListener('beforematch', () => {
    const tab = document.getElementById(panel.getAttribute('aria-labelledby'));
    if (tab) selectTourTab(tab);
  });
});

// 4. Scroll Reveal Animation (respects prefers-reduced-motion)
const revealItems = [...document.querySelectorAll('.reveal-item')];
if (matchMedia('(prefers-reduced-motion: no-preference)').matches && revealItems.length > 0 && 'IntersectionObserver' in window) {
  revealItems.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      el.classList.add('is-visible');
    }
  });
  document.documentElement.classList.add('reveal-ready');
  const revealObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
  );
  revealItems.filter((el) => !el.classList.contains('is-visible')).forEach((el) => revealObs.observe(el));
} else {
  revealItems.forEach((el) => el.classList.add('is-visible'));
}
