(() => {
  try {
    const params = new URLSearchParams(window.location.search);
    const isAssistant = params.get("mode") === "assistant"
      || Boolean(window.CadeiAssistantEnv?.isAssistantMode?.());
    if (isAssistant) {
      document.documentElement.classList.add("assistant-mode");
    }
  } catch {
    // Keep full-screen layout when query parameters cannot be parsed.
  }
})();
