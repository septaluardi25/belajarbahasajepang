(function () {
  try {
    var raw = window.localStorage.getItem("samido_ui_preferences");
    if (!raw) return;
    var parsed = JSON.parse(raw);
    if (parsed && parsed.state && parsed.state.theme === "dark") {
      document.documentElement.classList.add("dark");
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", "#171411");
    }
  } catch (_) {
    // Ignore storage access errors
  }
})();
