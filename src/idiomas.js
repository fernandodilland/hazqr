// Los 42 idiomas de la página, los mismos del blog de fernandodilland.com. La clave es el archivo de idiomas/ y el valor de `lang`.
//   nombre   cómo se llama en su propio idioma (selector)
//   bandera  archivo de public/banderas/
//   og       og:locale
//   rtl      se escribe de derecha a izquierda
//   propia   true si Instrument Serif y DM Sans cubren su alfabeto (si no, estilos.css usa las del sistema)
export const ORIGINAL = 'es';
/** El español va en la raíz; los demás, en su código. */
export const ruta = (idioma) => (idioma === ORIGINAL ? '/' : `/${idioma.toLowerCase()}/`);
export const IDIOMAS = {
  ar: { nombre: 'العربية', bandera: 'sa', og: 'ar_SA', rtl: true },
  bg: { nombre: 'Български', bandera: 'bg', og: 'bg_BG' },
  bn: { nombre: 'বাংলা', bandera: 'bd', og: 'bn_BD' },
  ca: { nombre: 'Català', bandera: 'es-ct', og: 'ca_ES', propia: true },
  cs: { nombre: 'Čeština', bandera: 'cz', og: 'cs_CZ', propia: true },
  da: { nombre: 'Dansk', bandera: 'dk', og: 'da_DK', propia: true },
  de: { nombre: 'Deutsch', bandera: 'de', og: 'de_DE', propia: true },
  el: { nombre: 'Ελληνικά', bandera: 'gr', og: 'el_GR' },
  en: { nombre: 'English', bandera: 'us', og: 'en_US', propia: true },
  es: { nombre: 'Español', bandera: 'mx', og: 'es_MX', propia: true },
  fa: { nombre: 'فارسی', bandera: 'ir', og: 'fa_IR', rtl: true },
  fi: { nombre: 'Suomi', bandera: 'fi', og: 'fi_FI', propia: true },
  fil: { nombre: 'Filipino', bandera: 'ph', og: 'fil_PH', propia: true },
  fr: { nombre: 'Français', bandera: 'fr', og: 'fr_FR', propia: true },
  he: { nombre: 'עברית', bandera: 'il', og: 'he_IL', rtl: true },
  hi: { nombre: 'हिन्दी', bandera: 'in', og: 'hi_IN' },
  hr: { nombre: 'Hrvatski', bandera: 'hr', og: 'hr_HR', propia: true },
  hu: { nombre: 'Magyar', bandera: 'hu', og: 'hu_HU', propia: true },
  id: { nombre: 'Bahasa Indonesia', bandera: 'id', og: 'id_ID', propia: true },
  it: { nombre: 'Italiano', bandera: 'it', og: 'it_IT', propia: true },
  ja: { nombre: '日本語', bandera: 'jp', og: 'ja_JP' },
  ko: { nombre: '한국어', bandera: 'kr', og: 'ko_KR' },
  mr: { nombre: 'मराठी', bandera: 'in', og: 'mr_IN' },
  ms: { nombre: 'Bahasa Melayu', bandera: 'my', og: 'ms_MY', propia: true },
  nl: { nombre: 'Nederlands', bandera: 'nl', og: 'nl_NL', propia: true },
  no: { nombre: 'Norsk', bandera: 'no', og: 'nb_NO', propia: true },
  pl: { nombre: 'Polski', bandera: 'pl', og: 'pl_PL', propia: true },
  'pt-BR': { nombre: 'Português (Brasil)', bandera: 'br', og: 'pt_BR', propia: true },
  ro: { nombre: 'Română', bandera: 'ro', og: 'ro_RO', propia: true },
  ru: { nombre: 'Русский', bandera: 'ru', og: 'ru_RU' },
  sk: { nombre: 'Slovenčina', bandera: 'sk', og: 'sk_SK', propia: true },
  sr: { nombre: 'Српски', bandera: 'rs', og: 'sr_RS' },
  sv: { nombre: 'Svenska', bandera: 'se', og: 'sv_SE', propia: true },
  ta: { nombre: 'தமிழ்', bandera: 'in', og: 'ta_IN' },
  te: { nombre: 'తెలుగు', bandera: 'in', og: 'te_IN' },
  th: { nombre: 'ไทย', bandera: 'th', og: 'th_TH' },
  tr: { nombre: 'Türkçe', bandera: 'tr', og: 'tr_TR', propia: true },
  uk: { nombre: 'Українська', bandera: 'ua', og: 'uk_UA' },
  ur: { nombre: 'اردو', bandera: 'pk', og: 'ur_PK', rtl: true },
  vi: { nombre: 'Tiếng Việt', bandera: 'vn', og: 'vi_VN' },
  'zh-Hans': { nombre: '简体中文', bandera: 'cn', og: 'zh_CN' },
  'zh-Hant': { nombre: '繁體中文', bandera: 'tw', og: 'zh_TW' },
};
