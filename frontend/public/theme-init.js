// Runs before first paint (see index.html). A stored "light" or "dark" pins the
// scheme; no stored value follows the system. CSS reads the meta (index.css).
try {
  var s = localStorage.getItem('color-scheme')
  if (s === 'light' || s === 'dark') document.querySelector('meta[name="color-scheme"]').content = s
} catch (e) { /* storage blocked: follow the system */ }
