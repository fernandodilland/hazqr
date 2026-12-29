// Solo en la portada (/): si el navegador está en otro de nuestros idiomas, abre la página en ese idioma.
// Va en el <head> y corre antes de pintar. No se mueve si el enlace trae un diseño (#…) ni con buscadores,
// que se anuncian en inglés y dejarían de ver la portada en español. Si se eligió un idioma en el botón, manda ese.
const OTROS_NOMBRES = { nb: 'no', nn: 'no', pt: 'pt-br', tl: 'fil', iw: 'he', in: 'id' };

function elige(idiomas) {
  for (const i of idiomas) {
    const c = i.toLowerCase();
    const base = c.split('-')[0];
    const suyo = base === 'zh' ? (/hant|tw|hk|mo/.test(c) ? 'zh-hant' : 'zh-hans') : (OTROS_NOMBRES[base] ?? base);
    if (__CODIGOS__.includes(suyo)) return suyo;
  }
  return 'es';
}

if (!location.hash && !/bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent)) {
  let elegido;
  try { elegido = localStorage.getItem('idioma'); } catch { /* sin permiso para guardar */ }
  const c = __CODIGOS__.includes(elegido) ? elegido : elige(navigator.languages ?? [navigator.language]);
  if (c !== 'es') location.replace(`/${c}/${location.search}`);
}
