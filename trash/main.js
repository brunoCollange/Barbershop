// Hamburger menu
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
if (hamburger) {
  hamburger.addEventListener('click', () => navLinks.classList.toggle('open'));
}

// Auto-dismiss flash
setTimeout(() => {
  document.querySelectorAll('.flash').forEach(f => f.remove());
}, 5000);
