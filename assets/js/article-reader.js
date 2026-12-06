/* Accessible reading controls shared by every generated editorial article. */
'use strict';

(function setupArticleReader() {
  const article = document.getElementById('article') || document.querySelector('main');
  if (!article) return;
  article.id ||= 'article';
  if (typeof article.hasAttribute === 'function' && !article.hasAttribute('tabindex')) article.tabIndex = -1;
  article.classList?.add('article-page');
  const hasSemanticBody = article.querySelector?.('.article-body');
  if (!hasSemanticBody) article.classList?.add('article-body');

  const articleBody = article.querySelector?.('.article-body') || (article.classList ? article : null);
  const articleHeader = article.querySelector?.('.article-page-header');

  // Fill missing reader furniture on newer article routes without editing their
  // saved prose or metadata. Existing routes keep their authored values.
  if (articleBody) {
    let utilities = article.querySelector('.reader-utilities');
    if (!utilities) {
      utilities = document.createElement('div');
      utilities.className = 'reader-utilities';
      utilities.setAttribute('role', 'group');
      utilities.setAttribute('aria-label', 'Reading preferences');
      const title = article.querySelector('h1');
      if (title && articleBody === article) title.after(utilities);
      else (article.querySelector('.article-reading-column') || articleBody).before(utilities);
    }

    if (!utilities.querySelector('.reading-time')) {
      const headerText = articleHeader?.textContent || '';
      const hasAuthoredTime = /(?:\d+\s*(?:min(?:ute)?s?)\s*(?:estimated\s*)?read|reading\s*time\s*:?\s*\d+)/i.test(headerText);
      if (!hasAuthoredTime) {
        const words = articleBody.innerText.trim().split(/\s+/).filter(Boolean).length;
        const readingTime = document.createElement('span');
        readingTime.className = 'reading-time';
        readingTime.textContent = `About ${Math.max(1, Math.ceil(words / 225))} min read`;
        utilities.prepend(readingTime);
      }
    }

    if (!utilities.querySelector('[data-reader-font]') && !utilities.querySelector('[data-text-size]')) {
      const controls = document.createElement('div'); controls.className = 'reader-font-controls'; controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', 'Article text size');
      [['decrease','A−','Make article text smaller'],['reset','A','Reset article text size'],['increase','A+','Make article text larger']].forEach(([action,label,description]) => {
        const button = document.createElement('button'); button.type = 'button'; button.dataset.readerFont = action; button.textContent = label; button.setAttribute('aria-label', description); controls.append(button);
      });
      utilities.append(controls);
    }

    if (!document.querySelector('[data-reading-progress],[data-article-progress]')) {
      const progress = document.createElement('progress');
      progress.className = 'reading-progress';
      progress.max = 100;
      progress.value = 0;
      progress.setAttribute('aria-label', 'Article reading progress');
      progress.dataset.readingProgress = '';
      document.body.prepend(progress);
    }

    if (!article.querySelector('[data-reader-toc]')) {
      const headings = [...articleBody.querySelectorAll('h2')].filter(heading => !heading.closest('.article-finish,.article-purpose,figure,[hidden]'));
      const usedIds = new Set([...document.querySelectorAll('[id]')].map(node => node.id));
      headings.forEach(heading => {
        if (heading.id) return;
        const base = (heading.textContent || 'article-section').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'article-section';
        let id = base; let suffix = 2;
        while (usedIds.has(id)) id = `${base}-${suffix++}`;
        heading.id = id; usedIds.add(id);
      });
      if (headings.length > 1) {
        const aside = document.createElement('aside'); aside.className = 'article-toc'; aside.setAttribute('aria-label', 'Article navigation');
        const details = document.createElement('details'); details.dataset.readerToc = '';
        const summary = document.createElement('summary'); summary.append(document.createTextNode('On this page '));
        const count = document.createElement('span'); count.textContent = `${headings.length} sections`; summary.append(count);
        const nav = document.createElement('nav'); nav.setAttribute('aria-label', 'Table of contents');
        const list = document.createElement('ol');
        headings.forEach(heading => {
          const item = document.createElement('li'); const link = document.createElement('a');
          link.href = `#${heading.id}`; link.dataset.tocLink = ''; link.textContent = heading.textContent.trim();
          item.append(link); list.append(item);
        });
        nav.append(list); details.append(summary, nav); aside.append(details);
        if (articleBody === article) {
          const firstSection = headings[0]?.closest('section') || headings[0];
          (firstSection || articleBody.lastElementChild).before(aside);
        } else (article.querySelector('.article-reader-layout') || articleBody).before(aside);
      }
    }
  }

  // Preserve the existing controls and event bindings; compact only their container.
  const utilities = document.querySelector('.reader-utilities');
  if (utilities && !utilities.querySelector('.reader-preferences')) {
    const details = document.createElement('details'); details.className = 'reader-preferences';
    const summary = document.createElement('summary'); summary.textContent = 'Reading settings';
    const panel = document.createElement('div'); panel.className = 'reader-preferences-panel';
    if (!utilities.querySelector('[data-reader-contrast]')) {
      const contrast = document.createElement('button'); contrast.type = 'button'; contrast.dataset.readerContrast = ''; contrast.textContent = 'High contrast';
      utilities.append(contrast);
    }
    if (!utilities.querySelector('[data-reader-theme]')) {
      const theme = document.createElement('button'); theme.type = 'button'; theme.dataset.readerTheme = ''; theme.textContent = 'Dark reading';
      utilities.append(theme);
    }
    utilities.querySelectorAll('.reader-font-controls,.reading-text-controls,[data-reader-font]:not(.reader-font-controls *),[data-reader-contrast],[data-reader-theme]').forEach(node => panel.append(node));
    details.append(summary, panel); utilities.prepend(details);
    const compactSettings = window.matchMedia('(max-width:700px)');
    const sizeSettings = () => { if (compactSettings.matches) details.open = false; };
    sizeSettings(); compactSettings.addEventListener?.('change', sizeSettings);
    details.addEventListener('keydown', event => { if (event.key === 'Escape') { details.open = false; summary.focus(); } });
  }

  // Keep reader settings tucked away on initial load. This avoids covering the
  // article on desktop while preserving the explicit, keyboard-accessible toggle.
  document.querySelectorAll('.reader-preferences,.reader-options').forEach(details => { details.open = false; });

  const body = document.body;
  body.classList?.add?.('article-reader-page');
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileToc = window.matchMedia('(max-width: 900px)');
  const control = document.querySelector('[data-back-to-top]');
  const progressBar = document.querySelector('[data-article-progress]');
  const toc = document.querySelector('[data-reader-toc]');
  const resume = document.querySelector('[data-reader-resume]');
  const storageKey = `ahmed-reader:${window.location.pathname}`;
  const preferenceKey = 'ahmed-reader-preferences';
  let ticking = false;
  let saveTimer = 0;

  const storage = {
    get(key) { try { return window.localStorage.getItem(key); } catch (_error) { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch (_error) { /* Optional enhancement. */ } },
    remove(key) { try { window.localStorage.removeItem(key); } catch (_error) { /* Optional enhancement. */ } },
  };
  const analytics = (name, parameters = {}) => window.AhmedAnalytics?.event(name, parameters);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const savedPreferences = (() => {
    try { const value = JSON.parse(storage.get(preferenceKey) || '{}'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch (_error) { return {}; }
  })();
  let readerScale = clamp(Number(savedPreferences.scale) || 1, .9, 1.25);
  let highContrast = savedPreferences.contrast === true;
  let darkReading = savedPreferences.dark === true;

  function savePreferences() {
    storage.set(preferenceKey, JSON.stringify({ scale: readerScale, contrast: highContrast, dark: darkReading }));
  }

  function applyPreferences() {
    root.style.setProperty('--reader-scale', readerScale);
    body.classList.toggle('reader-high-contrast', highContrast);
    body.classList.toggle('reader-dark', darkReading);
    const contrastButton = document.querySelector('[data-reader-contrast]');
    const themeButton = document.querySelector('[data-reader-theme]');
    contrastButton?.setAttribute('aria-pressed', String(highContrast));
    themeButton?.setAttribute('aria-pressed', String(darkReading));
    if (contrastButton) contrastButton.textContent = highContrast ? 'Standard contrast' : 'High contrast';
    if (themeButton) themeButton.textContent = darkReading ? 'Light reading' : 'Dark reading';
  }
  applyPreferences();
  analytics('article_opened', { article_path: window.location.pathname });

  document.querySelectorAll('[data-reader-font]').forEach((button) => {
    const visibleLabel = button.textContent.trim();
    const accessibleLabel = button.getAttribute('aria-label');
    if (['increase', 'decrease'].includes(button.dataset.readerFont) && visibleLabel && accessibleLabel) {
      button.setAttribute('aria-label', visibleLabel + ' ' + accessibleLabel);
    }
    button.addEventListener('click', () => {
      const action = button.dataset.readerFont;
      readerScale = action === 'increase' ? clamp(readerScale + .1, .9, 1.25) : action === 'decrease' ? clamp(readerScale - .1, .9, 1.25) : 1;
      applyPreferences();
      savePreferences();
      analytics('reader_text_size', { reader_scale: readerScale });
    });
  });
  document.querySelector('[data-reader-contrast]')?.addEventListener('click', () => {
    highContrast = !highContrast;
    applyPreferences();
    savePreferences();
    analytics('reader_contrast', { enabled: highContrast });
  });
  document.querySelector('[data-reader-theme]')?.addEventListener('click', () => {
    darkReading = !darkReading;
    applyPreferences();
    savePreferences();
    analytics('reader_theme', { theme: darkReading ? 'dark' : 'light' });
  });

  function updateTocMode() { if (toc) toc.open = !mobileToc.matches; }
  updateTocMode();
  mobileToc.addEventListener?.('change', updateTocMode);

  const tocLinks = [...document.querySelectorAll('[data-toc-link]')];
  const tocGroups = [...document.querySelectorAll('.article-toc .toc-children')];
  function revealTocTarget(hash) {
    const link = tocLinks.find(link => link.getAttribute('href') === hash);
    if (!link) return;
    let group = link.closest('details');
    while (group) {
      group.open = group === toc ? !mobileToc.matches : true;
      group = group.parentElement?.closest('details');
    }
  }
  revealTocTarget(window.location.hash);
  window.addEventListener('hashchange', () => revealTocTarget(window.location.hash));
  tocLinks.forEach(link => link.addEventListener('click', event => {
    if (!toc || !mobileToc.matches || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const hash = link.getAttribute('href');
    const target = link.getAttribute('target');
    if (!hash?.startsWith('#') || hash.length < 2 || link.hasAttribute('download') || (target && target !== '_self')) return;
    try { if (!document.getElementById(decodeURIComponent(hash.slice(1)))) return; } catch (_error) { return; }
    // Collapse before the browser measures the fragment destination and scrolls.
    // Leave the native click intact so its hash, history and focus behavior remain available.
    toc.open = false;
  }));

  // Use the table of contents as the single section registry, including introductory sections.
  const headings = tocLinks.length ? [...new Set(tocLinks.map(link => document.getElementById(link.getAttribute('href').slice(1))).filter(Boolean))] : [...document.querySelectorAll('.article-body h2[id]')].filter(heading => !heading.closest('.article-read-time-card'));
  const sectionMap = document.createElement('nav');
  sectionMap.className = 'article-section-map';
  sectionMap.setAttribute('aria-label', 'Article section navigation');
  sectionMap.innerHTML = `<button class="article-section-map-toggle" type="button" aria-expanded="false" aria-controls="article-section-map-panel"><span>Section</span><strong data-section-current>1</strong><span>of ${headings.length}</span><b>Sections</b></button><div id="article-section-map-panel" class="article-section-map-panel" hidden></div>`;
  const sectionToggle = sectionMap.querySelector('.article-section-map-toggle');
  const sectionPanel = sectionMap.querySelector('.article-section-map-panel');
  const sectionCurrent = sectionMap.querySelector('[data-section-current]');
  function setSectionMapOpen(open, restoreFocus = false) {
    sectionPanel.hidden = !open;
    sectionToggle.setAttribute('aria-expanded', String(open));
    if (restoreFocus) sectionToggle.focus({ preventScroll: true });
  }
  const sectionButtons = headings.map((heading, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    const label = tocLinks.find(link => link.getAttribute('href') === `#${heading.id}`)?.textContent || heading.textContent || `Article section ${index + 1}`;
    const number = document.createElement('span'); number.textContent = String(index + 1).padStart(2, '0');
    const title = document.createElement('b'); title.textContent = label.replace('#', '').trim();
    button.append(number, title);
    button.addEventListener('click', () => {
      heading.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
      setSectionMapOpen(false);
      window.setTimeout(() => {
        const target = heading.querySelector('.heading-anchor') || heading;
        if (target === heading && !heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }, reducedMotion.matches ? 0 : 500);
    });
    sectionPanel.appendChild(button);
    return button;
  });
  sectionToggle?.addEventListener('click', () => {
    setSectionMapOpen(sectionPanel.hidden);
  });
  sectionMap.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !sectionPanel.hidden) {
      event.preventDefault();
      setSectionMapOpen(false, true);
    }
  });
  sectionMap.addEventListener('focusout', event => {
    if (event.relatedTarget && !sectionMap.contains(event.relatedTarget)) setSectionMapOpen(false);
  });
  document.addEventListener('click', event => {
    if (!sectionMap.contains(event.target)) setSectionMapOpen(false);
  });
  if (sectionButtons.length > 1) document.body.appendChild(sectionMap);

  headings.forEach((heading) => {
    if (!/how to|steps|process|workflow|roadmap|checklist|implementation|method/i.test(heading.textContent || '')) return;
    let sibling = heading.nextElementSibling;
    while (sibling && sibling.tagName !== 'H2') {
      if (sibling.tagName === 'OL' && sibling.children.length >= 3 && sibling.children.length <= 12) {
        sibling.classList.add('article-step-sequence');
        [...sibling.children].forEach((item, index) => item.style.setProperty('--step-number', `'${String(index + 1).padStart(2, '0')}'`));
        break;
      }
      sibling = sibling.nextElementSibling;
    }
  });

  function savePosition() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      const maximum = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      storage.set(storageKey, JSON.stringify({ y: Math.round(window.scrollY), ratio: window.scrollY / maximum, savedAt: Date.now() }));
    }, 250);
  }
  function updateProgress() {
    // Position-based tracking also handles deep links and jumps past long sections.
    let activeIndex = 0;
    headings.forEach((heading,index) => { if (heading.getBoundingClientRect().top <= 150) activeIndex = index; });
    if (sectionCurrent) sectionCurrent.textContent = String(activeIndex + 1);
    tocLinks.forEach(link => { const active=link.getAttribute('href')===`#${headings[activeIndex]?.id}`; link.classList.toggle('is-active',active); if(active)link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
    tocGroups.forEach(group => {
      const current = !!group.querySelector('a.is-active');
      group.classList.toggle('is-current', current);
      group.closest('.toc-main-item')?.querySelector(':scope > a')?.classList.toggle('is-parent-current', current);
    });
    sectionButtons.forEach((button,index)=>{button.classList.toggle('is-active',index===activeIndex);if(index===activeIndex)button.setAttribute('aria-current','location');else button.removeAttribute('aria-current');});
    const maximum = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const readingColumn = document.querySelector('.article-reading-column') || article;
    const readingStart = readingColumn.getBoundingClientRect().top + window.scrollY;
    const readingEnd = readingStart + readingColumn.offsetHeight - window.innerHeight;
    const progress = clamp((window.scrollY - readingStart) / Math.max(1, readingEnd - readingStart), 0, 1);
    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
    if (control) {
      control.style.setProperty('--reader-progress', `${progress * 360}deg`);
      control.classList.toggle('is-visible', window.scrollY > Math.min(700, window.innerHeight * .72));
    }
    savePosition();
    ticking = false;
  }
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateProgress);
  }
  control?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    window.setTimeout(() => article.focus({ preventScroll: true }), reducedMotion.matches ? 0 : 550);
    analytics('article_back_to_top');
  });

  const savedPosition = (() => {
    try { return JSON.parse(storage.get(storageKey) || 'null'); } catch (_error) { return null; }
  })();
  if (resume && savedPosition?.y > 700 && savedPosition.ratio < .92) resume.hidden = false;
  document.querySelector('[data-reader-resume-action]')?.addEventListener('click', () => {
    window.scrollTo({ top: savedPosition.y, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    resume.hidden = true;
    analytics('reader_resume', { saved_ratio: Math.round(savedPosition.ratio * 100) });
  });
  document.querySelector('[data-reader-resume-dismiss]')?.addEventListener('click', () => {
    storage.remove(storageKey);
    resume.hidden = true;
  });

  const searchDialog = document.querySelector('[data-article-search]');
  const searchInput = document.querySelector('[data-article-search-input]');
  const searchResults = document.querySelector('[data-article-search-results]');
  const searchStatus = document.querySelector('[data-article-search-status]');
  const searchData = (() => {
    try { return JSON.parse(document.getElementById('article-search-data')?.textContent || '[]'); } catch (_error) { return []; }
  })();
  function renderSearch(query = '') {
    if (!searchResults || !searchStatus) return;
    const needle = query.trim().toLowerCase();
    searchResults.replaceChildren();
    if (needle.length < 2) {
      searchStatus.textContent = `Enter at least two characters to search ${searchData.length} original articles.`;
      return;
    }
    const matches = searchData.filter((item) => `${item.title} ${item.category} ${item.summary}`.toLowerCase().includes(needle)).slice(0, 8);
    searchStatus.textContent = `${matches.length} result${matches.length === 1 ? '' : 's'} shown for “${query.trim()}”.`;
    matches.forEach((item) => {
      const link = document.createElement('a');
      link.href = `/articles/${item.slug}/index.html`;
      const meta = document.createElement('small');
      meta.textContent = item.category;
      const title = document.createElement('strong');
      title.textContent = item.title;
      const summary = document.createElement('span');
      summary.textContent = item.summary;
      link.append(meta, title, summary);
      searchResults.appendChild(link);
    });
  }
  document.querySelector('[data-article-search-open]')?.addEventListener('click', () => {
    if (!searchDialog) return;
    if (typeof searchDialog.showModal === 'function') searchDialog.showModal(); else searchDialog.setAttribute('open', '');
    window.setTimeout(() => searchInput?.focus(), 0);
    analytics('article_search_open');
  });
  document.querySelector('[data-article-search-close]')?.addEventListener('click', () => searchDialog?.close());
  searchDialog?.addEventListener('click', (event) => { if (event.target === searchDialog) searchDialog.close(); });
  searchInput?.addEventListener('input', () => renderSearch(searchInput.value));

  document.querySelectorAll('.heading-anchor').forEach((anchor) => anchor.addEventListener('click', () => analytics('article_heading_link', { heading_id: anchor.getAttribute('href')?.slice(1) || '' })));
  document.querySelectorAll('.article-related-card').forEach((card) => card.addEventListener('click', () => analytics('related_article_click')));

  const completionButton = document.querySelector('[data-article-mark-complete]');
  if (completionButton) {
    const learningStorageKey = 'ahmed-learning-progress-v1';
    const learningPath = completionButton.dataset.learningPath;
    const articleSlug = document.querySelector('[data-article-slug]')?.dataset.articleSlug;
    const readLearningState = () => { try { return JSON.parse(storage.get(learningStorageKey) || '{}'); } catch (_error) { return {}; } };
    const renderCompletion = () => {
      const state = readLearningState();
      const complete = new Set(Array.isArray(state[learningPath]) ? state[learningPath] : []);
      const done = complete.has(articleSlug);
      completionButton.setAttribute('aria-pressed', String(done));
      completionButton.textContent = done ? 'Completed in this learning path' : `Mark this article complete in ${completionButton.textContent.replace(/^Mark this article complete in\s*/i, '')}`;
    };
    completionButton.addEventListener('click', () => {
      const state = readLearningState();
      const complete = new Set(Array.isArray(state[learningPath]) ? state[learningPath] : []);
      if (complete.has(articleSlug)) complete.delete(articleSlug); else complete.add(articleSlug);
      state[learningPath] = [...complete];
      storage.set(learningStorageKey, JSON.stringify(state));
      completionButton.setAttribute('aria-pressed', String(complete.has(articleSlug)));
      completionButton.textContent = complete.has(articleSlug) ? 'Completed in this learning path' : 'Mark this article complete';
      analytics('learning_step_updated', { learning_path: learningPath, step_slug: articleSlug, completed: complete.has(articleSlug) });
    });
    renderCompletion();
  }

  const feedbackPanel = document.querySelector('[data-article-feedback]');
  if (feedbackPanel) {
    const articleSlug = feedbackPanel.dataset.articleSlug || window.location.pathname;
    const articleTitle = feedbackPanel.dataset.articleTitle || document.title;
    const feedbackKey = `ahmed-article-feedback-v1:${articleSlug}`;
    const feedbackButtons = [...feedbackPanel.querySelectorAll('[data-feedback-value]')];
    const reasonPanel = feedbackPanel.querySelector('[data-feedback-reasons]');
    const reasonButtons = [...feedbackPanel.querySelectorAll('[data-feedback-reason]')];
    const feedbackStatus = feedbackPanel.querySelector('[data-feedback-status]');
    const shareStatus = feedbackPanel.querySelector('[data-share-status]');
    const nativeShare = feedbackPanel.querySelector('[data-share="native"]');
    const canonical = document.querySelector('link[rel="canonical"]')?.href || window.location.href.split('#')[0];

    const readFeedback = () => {
      try { return JSON.parse(storage.get(feedbackKey) || '{}'); } catch (_error) { return {}; }
    };
    const renderFeedback = (state = readFeedback()) => {
      feedbackButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.feedbackValue === state.value)));
      reasonButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.feedbackReason === state.reason)));
      if (reasonPanel) reasonPanel.hidden = !state.value;
      if (feedbackStatus) feedbackStatus.textContent = state.value ? 'Thank you. Your response has been saved on this device.' : '';
    };
    feedbackButtons.forEach((button) => button.addEventListener('click', () => {
      const state = { value: button.dataset.feedbackValue, reason: '', savedAt: new Date().toISOString() };
      storage.set(feedbackKey, JSON.stringify(state));
      renderFeedback(state);
      reasonPanel?.querySelector('button')?.focus();
      analytics('article_helpfulness_submitted', { article_slug: articleSlug, helpfulness: state.value });
    }));
    reasonButtons.forEach((button) => button.addEventListener('click', () => {
      const state = { ...readFeedback(), reason: button.dataset.feedbackReason, savedAt: new Date().toISOString() };
      storage.set(feedbackKey, JSON.stringify(state));
      renderFeedback(state);
      if (feedbackStatus) feedbackStatus.textContent = 'Thank you. Your response and optional reason have been saved on this device.';
      analytics('article_feedback_reason', { article_slug: articleSlug, reason: state.reason, helpfulness: state.value || 'unknown' });
    }));
    renderFeedback();

    if (nativeShare && typeof navigator.share === 'function') nativeShare.hidden = false;
    const shareTargets = {
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonical)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${articleTitle} ${canonical}`)}`,
      email: `mailto:?subject=${encodeURIComponent(articleTitle)}&body=${encodeURIComponent(`I thought you might find this useful: ${canonical}`)}`,
    };
    const copyUrl = async () => {
      try {
        await navigator.clipboard.writeText(canonical);
      } catch (_error) {
        const input = document.createElement('textarea');
        input.value = canonical;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      if (shareStatus) shareStatus.textContent = 'Article URL copied.';
      analytics('article_url_copied', { article_slug: articleSlug });
    };
    feedbackPanel.querySelectorAll('[data-share]').forEach((button) => button.addEventListener('click', async () => {
      const platform = button.dataset.share;
      if (platform === 'copy') return copyUrl();
      if (platform === 'native' && typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: articleTitle, text: articleTitle, url: canonical });
          if (shareStatus) shareStatus.textContent = 'Share options opened.';
          analytics('article_shared', { article_slug: articleSlug, platform: 'native' });
        } catch (error) {
          if (error?.name !== 'AbortError' && shareStatus) shareStatus.textContent = 'Sharing was not completed. You can copy the URL instead.';
        }
        return;
      }
      const target = shareTargets[platform];
      if (!target) return;
      if (platform === 'email') window.location.href = target;
      else window.open(target, '_blank', 'noopener,noreferrer,width=720,height=640');
      if (shareStatus) shareStatus.textContent = `${platform.charAt(0).toUpperCase()}${platform.slice(1)} sharing opened.`;
      analytics('article_shared', { article_slug: articleSlug, platform });
    }));
  }

  updateProgress();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  window.addEventListener('pagehide', savePosition);
})();

/* Continue through a numbered series using its published catalogue order. */
(async function addSeriesReadingOrder() {
  const article = document.querySelector('main article.article-body, main article, main');
  if (!article || !location.pathname.startsWith('/articles/')) return;
  const normalPath = path => path.replace(/(?:index\.html)?\/?$/, '').replace(/\/$/, '');
  try {
    const response = await fetch('/content/article-registry.json');
    if (!response.ok) return;
    const registry = await response.json();
    const current = registry.find(item => normalPath(item.url) === normalPath(location.pathname));
    if (!current?.seriesId || !Number.isInteger(current.seriesPosition)) return;
    const parts = registry.filter(item => item.status === 'Published' && item.seriesId === current.seriesId && Number.isInteger(item.seriesPosition)).sort((a,b) => a.seriesPosition - b.seriesPosition);
    const index = parts.findIndex(item => item.url === current.url);
    if (index < 0) return;
    const section = document.createElement('nav');
    section.setAttribute('aria-label', 'Series reading order');
    const heading = document.createElement('h2');
    heading.textContent = current.seriesTitle;
    section.append(heading);
    function link(item, label) {
      const anchor = document.createElement('a');
      anchor.href = item.url;
      anchor.textContent = label;
      return anchor;
    }
    for (const [item,label] of [[parts[index-1],'Previous part'],[parts[index+1],'Next part']]) {
      if (!item) continue;
      const line = document.createElement('p');
      line.append(link(item, label + ' · ' + item.title));
      section.append(line);
    }
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Series contents · ' + parts.length + ' parts';
    const list = document.createElement('ol');
    for (const part of parts) {
      const row = document.createElement('li');
      if (part.url === current.url) {
        row.textContent = part.title;
        row.setAttribute('aria-current','page');
      } else row.append(link(part,part.title));
      list.append(row);
    }
    details.append(summary,list);
    section.append(details);
    article.append(section);
  } catch { /* The original article remains readable if the catalogue is unavailable. */ }
})();

(function addPortfolioFieldNote() {
 const notes = {"/articles/article-mice-hotel-desks-coach-departures-abu-dhabi/index.html":["At Masarra DMC my work included airport and hotel representation for group movements. A practical handover is to give the dispatch lead the boarded count, outstanding names and departure decision before releasing the coach.","Experience: Masarra DMC, Abu Dhabi"],"/articles/article-fleet-control-tower-operations-dashboard/index.html":["In Cairo I coordinated approximately 15 vehicles and drivers. For a fleet handover, record the assigned driver, the latest confirmed vehicle status and who owns the next movement.","Experience: transport and fleet coordination, Cairo"],"/articles/article-professional-client-tour-quotation/index.html":["At Elmadina Tours I designed and quoted leisure packages and coordinated suppliers. Before issuing a quote, record the guest count used for the price and the trigger for a revised offer.","Experience: travel consulting, Cairo"]};
 const note = notes[location.pathname.replace(/\/$/, '/index.html')];
 const body = document.querySelector('main article, main');
 if (!note || !body) return;
 const aside = document.createElement('aside');
 const heading = document.createElement('h2');
 heading.textContent = 'From the field';
 const copy = document.createElement('p');
 copy.textContent = note[0];
 const source = document.createElement('a');
 source.href = '/profile/index.html#career';
 source.textContent = note[1];
 aside.append(heading,copy,source);
 body.append(aside);
})();
