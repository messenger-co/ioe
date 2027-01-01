const stored = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // private mode: the choice lasts until the tab closes
  }
};

const root = document.documentElement;
const button = document.getElementById('langButton');
const setLang = (lang) => {
  root.lang = lang;
  button.textContent = lang === 'vi' ? 'EN' : 'VI';
};

setLang(stored('lang') || 'vi'); // the audience is Vietnamese, whatever the browser says
button.addEventListener('click', () => {
  setLang(root.lang === 'vi' ? 'en' : 'vi');
  store('lang', root.lang);
});

root.dataset.theme = stored('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
document.getElementById('themeButton').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store('theme', root.dataset.theme);
});
