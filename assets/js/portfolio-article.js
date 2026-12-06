(() => {
  const article = document.querySelector(".article-body");

  const progress = document.querySelector("[data-reading-progress]");
  if (article && progress) {
    let frame = 0;
    const updateProgress = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
      const start = article.getBoundingClientRect().top + window.scrollY;
      const end = start + article.offsetHeight - window.innerHeight;
      const percent = end <= start ? 0 : Math.max(0, Math.min(100, ((window.scrollY - start) / (end - start)) * 100));
      progress.value = percent;
      progress.setAttribute("aria-valuetext", Math.round(percent) + "% read");
      });
    };
    window.addEventListener("scroll", updateProgress, {passive: true});
    window.addEventListener("resize", updateProgress, {passive: true});
    if ("ResizeObserver" in window) new ResizeObserver(updateProgress).observe(article);
    article.querySelectorAll("img").forEach(image => image.addEventListener("load", updateProgress, {once:true}));
    updateProgress();
  }

  if (article) {
    const status = document.querySelector("[data-text-size-status]");
    const sizes = ["small", "standard", "large", "larger"];
    const preferenceKey = "ahmed-article-text-size:" + location.pathname;
    let sizeIndex = 1;
    try { sizeIndex = Math.max(0, Math.min(sizes.length - 1, sizes.indexOf(localStorage.getItem(preferenceKey) || "standard"))); } catch {}
    const applySize = () => {
      const size = sizes[sizeIndex];
      if (size === "standard") article.removeAttribute("data-reading-size");
      else article.dataset.readingSize = size;
      if (status) status.textContent = "Article text size: " + size;
    };
    applySize();
    document.querySelectorAll("[data-text-size]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.textSize === "reset") sizeIndex = 1;
        else sizeIndex = Math.max(0, Math.min(sizes.length - 1, sizeIndex + (button.dataset.textSize === "increase" ? 1 : -1)));
        applySize();
        try { localStorage.setItem(preferenceKey, sizes[sizeIndex]); } catch {}
      });
    });
  }

  document.querySelectorAll("[data-copy-prompt]").forEach((button) => {
    button.addEventListener("click", async () => {
      const prompt = document.getElementById(button.dataset.copyPrompt);
      const status = button.closest(".prompt-card")?.querySelector(".copy-status") || document.querySelector(".copy-status");
      if (!prompt || !status) return;
      try {
        await navigator.clipboard.writeText(prompt.innerText);
        status.textContent = "Prompt copied.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(prompt);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = "Select the highlighted text and copy it.";
      }
    });
  });

  function shareStatus(button) {
    const panel = button.closest(".article-end-tools,.article-finish,.article-body") || button.parentElement;
    let status = panel?.querySelector("[data-article-share-status]");
    if (!status && panel) {
      status = document.createElement("p"); status.className = "share-status"; status.dataset.articleShareStatus = "";
      status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); panel.append(status);
    }
    return status;
  }

  async function copyLink(url, button) {
    const status = shareStatus(button);
    try {
      await navigator.clipboard.writeText(url);
      if (status) status.textContent = "Article link copied to clipboard.";
    } catch {
      let field = button.closest(".article-end-tools,.article-finish")?.querySelector("[data-article-share-url]");
      if (!field) {
        field = document.createElement("input"); field.type = "url"; field.readOnly = true; field.value = url;
        field.dataset.articleShareUrl = ""; field.setAttribute("aria-label", "Article link to copy");
        button.parentElement?.append(field);
      }
      field.hidden = false; field.focus(); field.select();
      if (status) status.textContent = "Clipboard access is unavailable. The article link is selected; copy it with your device’s copy command.";
    }
  }

  document.querySelectorAll("[data-share-article]").forEach((button) => {
    const actions = button.parentElement;
    if (actions && !actions.querySelector("[data-copy-article-link]")) {
      const copy = document.createElement("button"); copy.type = "button"; copy.dataset.copyArticleLink = ""; copy.textContent = "Copy link";
      button.insertAdjacentElement("afterend", copy);
    }
  });

  document.querySelectorAll("[data-share-article]").forEach((button) => {
    button.addEventListener("click", async () => {
      const title = document.querySelector("main h1")?.innerText || document.title;
      const data = {title, text: title, url: location.href};
      if (navigator.share) {
        try {
          await navigator.share(data);
        } catch (error) {
          if (error.name !== "AbortError") await copyLink(data.url, button);
        }
      } else {
        await copyLink(data.url, button);
      }
    });
  });

  document.querySelectorAll("[data-copy-article-link]").forEach(button => {
    button.addEventListener("click", () => copyLink(location.href, button));
  });

  document.querySelectorAll("[data-video-module]").forEach((module) => {
    const button = module.querySelector("[data-youtube-id]");
    if (button && /^[\w-]{11}$/.test(button.dataset.youtubeId || "")) {
      module.hidden = false;
    }
  });

  document.querySelectorAll("[data-youtube-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.youtubeId;
      if (!/^[\w-]{11}$/.test(id)) return;
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1";
      frame.title = button.dataset.videoTitle || "Video briefing";
      frame.loading = "lazy";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      button.replaceWith(frame);
    });
  });
})();
