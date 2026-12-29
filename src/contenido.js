// Tipos de contenido: qué campos pide cada uno y qué texto lleva dentro el código.
// Lo que se lee en la página está en idiomas/: tipo_<tipo> y c_<campo> (o la clave `rotulo`, si el campo la trae).
// `en` es el nombre público en inglés, que aceptan los enlaces, la API y el MCP.
// Cada `armar` recibe los valores del formulario y devuelve el texto, o '' si falta algo indispensable.

const limpio = (v) => (v ?? '').trim();
const escapaWifi = (v) => (v ?? '').replace(/([\\;,:"])/g, '\\$1');
const escapaTarjeta = (v) => limpio(v).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** Deja dígitos y el + inicial. */
export const telefono = (v) => {
  const t = limpio(v);
  const digitos = t.replace(/\D/g, '');
  return digitos && (t.startsWith('+') ? `+${digitos}` : digitos);
};

/** WhatsApp exige la lada del país. Con `lada`, se agrega a los números de 10 dígitos sin + (la página en español usa 52). */
export const telefonoWhatsApp = (v, lada = '') => {
  const t = telefono(v);
  return t.startsWith('+') ? t.slice(1) : t.length === 10 ? `${lada}${t}` : t;
};

export const enlace = (v) => {
  const t = limpio(v);
  return !t || /^[a-z][a-z\d+.-]*:(?!\d)/i.test(t) ? t : `https://${t}`;
};

const fechaCalendario = (v) => limpio(v).replace(/[-:]/g, '').padEnd(15, '0');

export const TIPOS = {
  url: {
    campos: [{ id: 'url', en: 'url', tipo: 'url', ejemplo: 'https://example.com', necesario: true }],
    armar: (v) => enlace(v.url),
  },
  text: {
    campos: [{ id: 'texto', en: 'text', tipo: 'textarea', necesario: true }],
    armar: (v) => limpio(v.texto),
  },
  wifi: {
    campos: [
      { id: 'red', en: 'ssid', necesario: true },
      { id: 'clave', en: 'password' },
      { id: 'seguridad', en: 'security', opciones: [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'c_sin_clave']] },
      { id: 'oculta', en: 'hidden', tipo: 'checkbox' },
    ],
    aviso: 'aviso_wifi',
    armar: (v) => {
      if (!v.red) return '';
      const seguridad = v.clave && v.seguridad !== 'nopass' ? v.seguridad || 'WPA' : 'nopass';
      const clave = seguridad === 'nopass' ? '' : `P:${escapaWifi(v.clave)};`;
      return `WIFI:T:${seguridad};S:${escapaWifi(v.red)};${clave}${v.oculta ? 'H:true;' : ''};`;
    },
  },
  contact: {
    campos: [
      { id: 'nombre', en: 'first_name', necesario: true },
      { id: 'apellido', en: 'last_name' },
      { id: 'tel', en: 'phone', tipo: 'tel' },
      { id: 'correo', en: 'email', tipo: 'email', ejemplo: 'ana@example.com' },
      { id: 'empresa', en: 'company' },
      { id: 'puesto', en: 'job_title' },
      { id: 'web', en: 'website', rotulo: 'c_url', tipo: 'url', ejemplo: 'https://example.com' },
    ],
    armar: (v) => {
      if (!limpio(v.nombre)) return '';
      const e = escapaTarjeta;
      return [
        'BEGIN:VCARD', 'VERSION:3.0',
        `N:${e(v.apellido)};${e(v.nombre)};;;`,
        `FN:${[e(v.nombre), e(v.apellido)].filter(Boolean).join(' ')}`,
        e(v.empresa) && `ORG:${e(v.empresa)}`,
        e(v.puesto) && `TITLE:${e(v.puesto)}`,
        telefono(v.tel) && `TEL;TYPE=CELL:${telefono(v.tel)}`,
        limpio(v.correo) && `EMAIL:${limpio(v.correo)}`,
        limpio(v.web) && `URL:${enlace(v.web)}`,
        'END:VCARD',
      ].filter(Boolean).join('\r\n');
    },
  },
  whatsapp: {
    campos: [
      { id: 'tel', en: 'phone', tipo: 'tel', necesario: true, ayuda: 'ayuda_tel' },
      { id: 'mensaje', en: 'message', tipo: 'textarea' },
    ],
    armar: (v, { lada } = {}) => {
      const t = telefonoWhatsApp(v.tel, lada);
      const m = limpio(v.mensaje);
      return t && `https://wa.me/${t}${m ? `?text=${encodeURIComponent(m)}` : ''}`;
    },
  },
  phone: {
    campos: [{ id: 'tel', en: 'phone', tipo: 'tel', necesario: true }],
    armar: (v) => telefono(v.tel) && `tel:${telefono(v.tel)}`,
  },
  sms: {
    campos: [
      { id: 'tel', en: 'phone', tipo: 'tel', necesario: true },
      { id: 'mensaje', en: 'message', tipo: 'textarea' },
    ],
    armar: (v) => telefono(v.tel) && `SMSTO:${telefono(v.tel)}:${limpio(v.mensaje)}`,
  },
  email: {
    campos: [
      { id: 'correo', en: 'email', tipo: 'email', ejemplo: 'ana@example.com', necesario: true },
      { id: 'asunto', en: 'subject' },
      { id: 'mensaje', en: 'message', tipo: 'textarea' },
    ],
    armar: (v) => {
      const para = limpio(v.correo);
      const extra = [['subject', v.asunto], ['body', v.mensaje]]
        .filter(([, x]) => limpio(x)).map(([k, x]) => `${k}=${encodeURIComponent(limpio(x))}`).join('&');
      return para && `mailto:${para}${extra ? `?${extra}` : ''}`;
    },
  },
  maps: {
    campos: [{ id: 'lugar', en: 'location', necesario: true }],
    armar: (v) => limpio(v.lugar) && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(limpio(v.lugar))}`,
  },
  event: {
    campos: [
      { id: 'titulo', en: 'title', necesario: true },
      { id: 'inicio', en: 'start', tipo: 'datetime-local', necesario: true },
      { id: 'fin', en: 'end', tipo: 'datetime-local' },
      { id: 'lugar', en: 'location', rotulo: 'c_sitio' },
      { id: 'notas', en: 'notes', tipo: 'textarea' },
    ],
    revisar: (v) => (v.inicio && v.fin && v.fin <= v.inicio ? 'evento_fechas' : ''),
    armar: (v) => {
      if (!limpio(v.titulo) || !v.inicio) return '';
      const e = escapaTarjeta;
      return [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
        `SUMMARY:${e(v.titulo)}`,
        `DTSTART:${fechaCalendario(v.inicio)}`,
        v.fin && `DTEND:${fechaCalendario(v.fin)}`,
        e(v.lugar) && `LOCATION:${e(v.lugar)}`,
        e(v.notas) && `DESCRIPTION:${e(v.notas)}`,
        'END:VEVENT', 'END:VCALENDAR',
      ].filter(Boolean).join('\r\n');
    },
  },
};

// Enlaces compartidos con la versión de 2025: #tipo&1=…&2=…&3=…
const ANTERIORES = {
  url: ['url'], text: ['texto'], phone: ['tel'], maps: ['lugar'],
  whatsapp: ['tel', 'mensaje'], sms: ['tel', 'mensaje'], wifi: ['red', 'clave', 'seguridad'],
};

export function leerEnlace(hash) {
  const [tipoLeido, ...resto] = hash.replace(/^#/, '').split('&');
  const datos = {};
  for (const par of resto) {
    const i = par.indexOf('=');
    if (i < 1) continue;
    try { datos[par.slice(0, i)] = decodeURIComponent(par.slice(i + 1)); } catch { /* parte dañada: se ignora */ }
  }
  let tipo = tipoLeido === 'drive' ? 'url' : tipoLeido;
  if (tipo === 'location') {
    tipo = 'maps';
    if (datos[1] && datos[2]) datos[1] = `${datos[1]}, ${datos[2]}`;
  }
  if (/^\d+x\d+$/.test(datos.s ?? '')) datos.medida ??= String(parseInt(datos.s, 10));
  if (!Object.hasOwn(TIPOS, tipo)) return null;
  const valores = {};
  (ANTERIORES[tipo] ?? []).forEach((id, i) => { if (datos[i + 1]) valores[id] = datos[i + 1]; });
  if (valores.seguridad === 'Ninguna') valores.seguridad = 'nopass';
  for (const { id, en } of TIPOS[tipo].campos) if (datos[id] ?? datos[en]) valores[id] = datos[id] ?? datos[en];
  if (/^none$/i.test(valores.seguridad)) valores.seguridad = 'nopass';
  if (valores.oculta === 'false') delete valores.oculta;
  return { tipo, valores, datos };
}

export const escribirEnlace = (tipo, valores, estilo = {}) =>
  `#${[tipo, ...Object.entries({ ...valores, ...estilo }).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`)].join('&')}`;
