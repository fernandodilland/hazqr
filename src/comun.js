// Selector de idioma y pie «Para IA»: lo que comparten todas las páginas. Sin JavaScript, los enlaces funcionan igual.

const idiomas = document.querySelector('.idiomas');
idiomas.addEventListener('toggle', () => {
  const lista = idiomas.querySelector('ul');
  const suyo = lista.querySelector('[aria-current]');
  if (idiomas.open) lista.scrollTop = suyo.offsetTop - lista.clientHeight / 2 + suyo.offsetHeight / 2;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !idiomas.open) return;
  idiomas.open = false;
  idiomas.querySelector('summary').focus();
});
document.addEventListener('click', (e) => { if (!idiomas.contains(e.target)) idiomas.open = false; });
idiomas.addEventListener('focusout', (e) => { if (e.relatedTarget && !idiomas.contains(e.relatedTarget)) idiomas.open = false; });

/* Pie «Para IA»: los textos vienen en la página; si no se puede copiar, el enlace se abre */

for (const a of document.querySelectorAll('.pie-ia [data-copiar]')) {
  a.addEventListener('click', async (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !navigator.clipboard) return;
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(a.dataset.copiar || JSON.parse(document.getElementById('pagina-md').textContent));
      const antes = (a.dataset.texto ??= a.textContent);
      a.textContent = a.closest('.pie-ia').dataset.copiado;
      setTimeout(() => { a.textContent = antes; }, 2000);
    } catch { location.href = a.href; }
  });
}
