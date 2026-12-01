(() => {
  const button = document.getElementById("copyBib");
  const citation = document.getElementById("bibText");
  if (!button || !citation) return;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(citation.textContent);
      button.textContent = "Copied!";
      button.classList.add("copied");
    } catch (_) {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(citation);
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "Press Ctrl/Cmd+C";
    }
    setTimeout(() => {
      button.textContent = "Copy";
      button.classList.remove("copied");
    }, 2500);
  });
})();
