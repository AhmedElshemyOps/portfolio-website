(() => {
  const article = document.querySelector(".article-body");

  const progress = document.querySelector("[data-reading-progress]");
  if (article && progress) {
    const updateProgress = () => {
      const start = article.getBoundingClientRect().top + window.scrollY;
      const end = start + article.offsetHeight - window.innerHeight;
      const percent = end <= start ? 0 : Math.max(0, Math.min(100, ((window.scrollY - start) / (end - start)) * 100));
      progress.value = percent;
      progress.setAttribute("aria-valuetext", Math.round(percent) + "% read");
    };
    window.addEventListener("scroll", updateProgress, {passive: true});
    window.addEventListener("resize", updateProgress, {passive: true});
    updateProgress();
  }

  if (article) {
    const status = document.querySelector("[data-text-size-status]");
    const sizes = ["small", "standard", "large", "larger"];
    let sizeIndex = 1;
    document.querySelectorAll("[data-text-size]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.textSize === "reset") sizeIndex = 1;
        else sizeIndex = Math.max(0, Math.min(sizes.length - 1, sizeIndex + (button.dataset.textSize === "increase" ? 1 : -1)));
        const size = sizes[sizeIndex];
        if (size === "standard") article.removeAttribute("data-reading-size");
        else article.dataset.readingSize = size;
        if (status) status.textContent = "Article text size: " + size;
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

  async function copyLink(url, button) {
    try {
      await navigator.clipboard.writeText(url);
      button.textContent = "Link copied";
    } catch {
      button.textContent = "Copy the page URL from your browser";
    }
  }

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
