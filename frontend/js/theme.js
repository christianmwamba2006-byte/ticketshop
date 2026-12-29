(() => {
  const storageKey = 'ticketshop-theme';
  const root = document.documentElement;
  const button = document.getElementById('themeToggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    const selected = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = selected;
    if (metaTheme) metaTheme.content = selected === 'dark' ? '#11151b' : '#f3f5f8';
    if (button) {
      const darkEnabled = selected === 'dark';
      button.setAttribute('aria-pressed', String(darkEnabled));
      button.setAttribute('aria-label', darkEnabled ? 'Activer le thème clair' : 'Activer le thème sombre');
      const icon = button.querySelector('[aria-hidden="true"]');
      if (icon) icon.textContent = darkEnabled ? '☀' : '◐';
    }
  }

  let savedTheme = 'light';
  try {
    savedTheme = localStorage.getItem(storageKey) || 'light';
  } catch (error) {
    console.warn('Le thème ne peut pas être mémorisé dans ce navigateur.', error);
  }
  applyTheme(savedTheme);

  if (button) {
    button.addEventListener('click', () => {
      const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      try {
        localStorage.setItem(storageKey, nextTheme);
      } catch (error) {
        console.warn('Le thème ne peut pas être mémorisé dans ce navigateur.', error);
      }
    });
  }
})();
