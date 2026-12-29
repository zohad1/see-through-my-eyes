// Nothing on this page is sent anywhere.
addEventListener('submit', (event) => event.preventDefault());
addEventListener('click', (event) => {
  if (event.target.closest('a[href="#"]')) event.preventDefault();
  if (event.target.closest('.bar button')) event.target.closest('.bar').remove();
});

// The message goes away on its own, whether somebody has read it or not.
const toast = document.querySelector('.toast');
if (toast) setTimeout(() => toast.classList.add('gone'), 7000);
