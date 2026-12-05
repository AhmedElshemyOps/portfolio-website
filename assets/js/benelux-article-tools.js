(() => {
  const copy = document.querySelector("[data-copy-prompt]");
  const status = document.querySelector(".copy-status");
  if (copy && status) copy.addEventListener("click", async () => {
    const prompt = document.getElementById(copy.dataset.copyPrompt);
    if (!prompt) return;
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

  const share = document.querySelector("[data-share-article]");
  if (share) share.addEventListener("click", async () => {
    const data = {title: document.title, text: "The Benelux Outbound Travel Market: A B2B Opportunity Map", url: location.href};
    if (navigator.share) {
      try { await navigator.share(data); } catch (error) { if (error.name !== "AbortError") await copyLink(data.url); }
    } else await copyLink(data.url);
  });
  async function copyLink(url) {
    try { await navigator.clipboard.writeText(url); share.textContent = "Link copied"; }
    catch { share.textContent = "Copy the page URL from your browser"; }
  }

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