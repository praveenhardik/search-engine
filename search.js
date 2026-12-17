(function () {
  const STORAGE_KEYS = {
    theme: "inpand_theme",
    provider: "inpand_provider",
    history: "inpand_history"
  };

  const searchForm = document.getElementById("searchForm");
  const searchInput = document.getElementById("searchInput");
  const clearInputBtn = document.getElementById("clearInputBtn");
  const providerSelect = document.getElementById("providerSelect");
  const categoryTabs = document.querySelectorAll(".cat-btn");
  const recentSection = document.getElementById("recentSection");
  const recentChips = document.getElementById("recentChips");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const setupBtn = document.getElementById("setupBtn");
  const setupModal = document.getElementById("setupModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const chromeSearchUrlCode = document.getElementById("chromeSearchUrlCode");
  const copySearchUrlBtn = document.getElementById("copySearchUrlBtn");

  let activeCategory = "all";

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeIcon.textContent = theme === "light" ? "🌙" : "☀️";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function buildSearchUrl(query, provider, category) {
    const trimmed = query.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return `/search?q=${encodeURIComponent(trimmed)}&provider=${encodeURIComponent(provider)}&category=${encodeURIComponent(category)}`;
    }

    const q = encodeURIComponent(trimmed);
    const routes = {
      google: {
        all: `https://www.google.com/search?q=${q}`,
        images: `https://www.google.com/search?tbm=isch&q=${q}`,
        videos: `https://www.google.com/search?tbm=vid&q=${q}`,
        news: `https://www.google.com/search?tbm=nws&q=${q}`,
        maps: `https://www.google.com/maps/search/${q}`
      },
      duckduckgo: {
        all: `https://duckduckgo.com/?q=${q}`,
        images: `https://duckduckgo.com/?q=${q}&iax=images&ia=images`,
        videos: `https://duckduckgo.com/?q=${q}&iax=videos&ia=videos`,
        news: `https://duckduckgo.com/?q=${q}&iar=news&ia=news`,
        maps: `https://duckduckgo.com/?q=${q}&iaxm=maps`
      },
      bing: {
        all: `https://www.bing.com/search?q=${q}`,
        images: `https://www.bing.com/images/search?q=${q}`,
        videos: `https://www.bing.com/videos/search?q=${q}`,
        news: `https://www.bing.com/news/search?q=${q}`,
        maps: `https://www.bing.com/maps?q=${q}`
      },
      brave: {
        all: `https://search.brave.com/search?q=${q}`,
        images: `https://search.brave.com/images?q=${q}`,
        videos: `https://search.brave.com/videos?q=${q}`,
        news: `https://search.brave.com/news?q=${q}`,
        maps: `https://www.google.com/maps/search/${q}`
      },
      wikipedia: {
        all: `https://en.wikipedia.org/w/index.php?search=${q}`
      },
      youtube: {
        all: `https://www.youtube.com/results?search_query=${q}`
      }
    };

    const providerRoutes = routes[provider] || routes.google;
    return providerRoutes[category] || providerRoutes.all;
  }

  function getHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistoryItem(query) {
    const clean = query.trim();
    if (!clean) return;
    const updated = [clean, ...getHistory().filter((item) => item !== clean)].slice(0, 8);
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(updated));
  }

  function renderHistory() {
    const items = getHistory();
    recentChips.innerHTML = "";

    if (items.length === 0) {
      recentSection.classList.add("hidden");
      return;
    }

    recentSection.classList.remove("hidden");
    items.forEach((term) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recent-chip";
      btn.textContent = term;
      btn.addEventListener("click", () => {
        searchInput.value = term;
        runSearch(term);
      });
      recentChips.appendChild(btn);
    });
  }

  function runSearch(query) {
    const clean = query.trim();
    if (!clean) return;
    saveHistoryItem(clean);
    const targetUrl = buildSearchUrl(clean, providerSelect.value, activeCategory);
    window.location.href = targetUrl;
  }

  if (
    (window.location.protocol === "http:" || window.location.protocol === "https:") &&
    chromeSearchUrlCode &&
    copySearchUrlBtn
  ) {
    const localSearchTemplate = `${window.location.origin}/search?q=%s`;
    chromeSearchUrlCode.textContent = localSearchTemplate;
    copySearchUrlBtn.dataset.copy = localSearchTemplate;
  }

  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "dark";
  applyTheme(savedTheme);

  const savedProvider = localStorage.getItem(STORAGE_KEYS.provider) || "google";
  providerSelect.value = savedProvider;

  renderHistory();

  searchInput.addEventListener("input", () => {
    clearInputBtn.classList.toggle("hidden", searchInput.value.length === 0);
  });

  clearInputBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearInputBtn.classList.add("hidden");
    searchInput.focus();
  });

  providerSelect.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.provider, providerSelect.value);
  });

  categoryTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      categoryTabs.forEach((btn) => {
        btn.classList.remove("active");
        btn.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      activeCategory = tab.dataset.category || "all";
    });
  });

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    runSearch(searchInput.value);
  });

  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.history);
    renderHistory();
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  setupBtn.addEventListener("click", () => {
    setupModal.showModal();
  });

  closeModalBtn.addEventListener("click", () => {
    setupModal.close();
  });

  setupModal.addEventListener("click", (event) => {
    if (event.target === setupModal) {
      setupModal.close();
    }
  });

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        const original = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = original;
        }, 1400);
      } catch {
        btn.textContent = "Select & Copy";
      }
    });
  });
})();