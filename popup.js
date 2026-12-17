(function () {
  const PROVIDER_KEY = "inpand_provider";
  const THEME_KEY = "inpand_theme";

  const popupForm = document.getElementById("popupSearchForm");
  const popupInput = document.getElementById("popupSearchInput");
  const popupProvider = document.getElementById("popupProvider");

  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const savedProvider = localStorage.getItem(PROVIDER_KEY) || "google";
  popupProvider.value = savedProvider;

  popupProvider.addEventListener("change", () => {
    localStorage.setItem(PROVIDER_KEY, popupProvider.value);
  });

  function getSearchUrl(query, provider) {
    const trimmed = query.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    const q = encodeURIComponent(trimmed);
    switch (provider) {
      case "duckduckgo":
        return `https://duckduckgo.com/?q=${q}`;
      case "bing":
        return `https://www.bing.com/search?q=${q}`;
      case "brave":
        return `https://search.brave.com/search?q=${q}`;
      case "wikipedia":
        return `https://en.wikipedia.org/w/index.php?search=${q}`;
      case "youtube":
        return `https://www.youtube.com/results?search_query=${q}`;
      case "google":
      default:
        return `https://www.google.com/search?q=${q}`;
    }
  }

  popupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = popupInput.value.trim();
    if (!query) return;

    const targetUrl = getSearchUrl(query, popupProvider.value);
    if (typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url: targetUrl });
    } else {
      window.open(targetUrl, "_blank", "noopener");
    }
  });
})();