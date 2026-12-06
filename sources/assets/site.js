// Vidéos YouTube : la vignette s'affiche d'abord ; le lecteur (youtube-nocookie) n'est chargé qu'au clic.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a.lancer[data-youtube]');
  if (!a) return;
  e.preventDefault();
  var f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.youtube + '?autoplay=1&rel=0';
  f.title = 'Vidéo YouTube';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  a.replaceWith(f);
});
