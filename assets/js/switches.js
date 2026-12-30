/** Menu bar: one-click switches for dark/light mode and for the language. */
(function () {
  const theme = document.querySelector('.theme-toggle');
  const language = document.querySelector('.language-toggle');

  if (theme) {
    theme.addEventListener('click', (e) => {
      e.preventDefault();
      const next = document.body.classList.contains('dark') ? 'light' : 'dark';
      document.querySelector(`.js-set-theme-${next}`).click();
    });
  }

  // Stay in the same section when the language changes
  if (language) {
    language.addEventListener('click', () => {
      const sections = [...document.querySelectorAll('.home-section[id]')];
      const current = sections.filter((s) => s.getBoundingClientRect().top < window.innerHeight * 0.4).pop();
      language.hash = current && window.scrollY > 100 ? current.id : '';
    });
  }
})();
