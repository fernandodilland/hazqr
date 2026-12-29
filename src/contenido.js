// Tipos de contenido: qué campos pide cada uno y qué texto lleva dentro el código.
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

/** WhatsApp exige la lada del país; 10 dígitos sin + se toman como México. */
export const telefonoWhatsApp = (v) => {
  const t = telefono(v);
  return t.startsWith('+') ? t.slice(1) : t.length === 10 ? `52${t}` : t;
};

export const enlace = (v) => {
  const t = limpio(v);
  return !t || /^[a-z][a-z\d+.-]*:(?!\d)/i.test(t) ? t : `https://${t}`;
};

const fechaCalendario = (v) => limpio(v).replace(/[-:]/g, '').padEnd(15, '0');

export const TIPOS = {
  url: {
    nombre: 'Enlace',
    campos: [{ id: 'url', etiqueta: 'Dirección web', tipo: 'url', ejemplo: 'https://ejemplo.com', necesario: true }],
    armar: (v) => enlace(v.url),
  },
  text: {
    nombre: 'Texto',
    campos: [{ id: 'texto', etiqueta: 'Texto', tipo: 'textarea', ejemplo: 'Escribe lo que quieras', necesario: true }],
    armar: (v) => limpio(v.texto),
  },
  wifi: {
    nombre: 'Wi-Fi',
    campos: [
      { id: 'red', etiqueta: 'Nombre de la red', ejemplo: 'Mi red', necesario: true },
      { id: 'clave', etiqueta: 'Contraseña de la red', ejemplo: 'Tal como la escribes al conectarte' },
      { id: 'seguridad', etiqueta: 'Seguridad', opciones: [['WPA', 'WPA, WPA2 o WPA3'], ['WEP', 'WEP (antigua)'], ['nopass', 'Sin contraseña']] },
      { id: 'oculta', etiqueta: 'La red está oculta', tipo: 'checkbox' },
    ],
    aviso: 'La contraseña queda escrita dentro del código: quien lo escanee puede verla.',
    armar: (v) => {
      if (!v.red) return '';
      const seguridad = v.clave && v.seguridad !== 'nopass' ? v.seguridad || 'WPA' : 'nopass';
      const clave = seguridad === 'nopass' ? '' : `P:${escapaWifi(v.clave)};`;
      return `WIFI:T:${seguridad};S:${escapaWifi(v.red)};${clave}${v.oculta ? 'H:true;' : ''};`;
    },
  },
  contact: {
    nombre: 'Contacto',
    campos: [
      { id: 'nombre', etiqueta: 'Nombre', ejemplo: 'Ana', necesario: true },
      { id: 'apellido', etiqueta: 'Apellidos', ejemplo: 'López' },
      { id: 'tel', etiqueta: 'Teléfono', tipo: 'tel', ejemplo: '+52 81 1234 5678' },
      { id: 'correo', etiqueta: 'Correo', tipo: 'email', ejemplo: 'ana@ejemplo.com' },
      { id: 'empresa', etiqueta: 'Empresa', ejemplo: 'Mi empresa' },
      { id: 'puesto', etiqueta: 'Puesto', ejemplo: 'Ventas' },
      { id: 'web', etiqueta: 'Página web', tipo: 'url', ejemplo: 'https://ejemplo.com' },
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
    nombre: 'WhatsApp',
    campos: [
      { id: 'tel', etiqueta: 'Número', tipo: 'tel', ejemplo: '81 1234 5678', necesario: true, ayuda: 'Con 10 dígitos se agrega la lada de México (52). Para otro país, escribe + y su lada.' },
      { id: 'mensaje', etiqueta: 'Mensaje', tipo: 'textarea', ejemplo: 'Hola, quiero información' },
    ],
    armar: (v) => {
      const t = telefonoWhatsApp(v.tel);
      const m = limpio(v.mensaje);
      return t && `https://wa.me/${t}${m ? `?text=${encodeURIComponent(m)}` : ''}`;
    },
  },
  phone: {
    nombre: 'Teléfono',
    campos: [{ id: 'tel', etiqueta: 'Número', tipo: 'tel', ejemplo: '+52 81 1234 5678', necesario: true }],
    armar: (v) => telefono(v.tel) && `tel:${telefono(v.tel)}`,
  },
  sms: {
    nombre: 'SMS',
    campos: [
      { id: 'tel', etiqueta: 'Número', tipo: 'tel', ejemplo: '+52 81 1234 5678', necesario: true },
      { id: 'mensaje', etiqueta: 'Mensaje', tipo: 'textarea', ejemplo: 'Hola' },
    ],
    armar: (v) => telefono(v.tel) && `SMSTO:${telefono(v.tel)}:${limpio(v.mensaje)}`,
  },
  email: {
    nombre: 'Correo',
    campos: [
      { id: 'correo', etiqueta: 'Para', tipo: 'email', ejemplo: 'ana@ejemplo.com', necesario: true },
      { id: 'asunto', etiqueta: 'Asunto', ejemplo: 'Cotización' },
      { id: 'mensaje', etiqueta: 'Mensaje', tipo: 'textarea', ejemplo: 'Hola, quisiera…' },
    ],
    armar: (v) => {
      const para = limpio(v.correo);
      const extra = [['subject', v.asunto], ['body', v.mensaje]]
        .filter(([, x]) => limpio(x)).map(([k, x]) => `${k}=${encodeURIComponent(limpio(x))}`).join('&');
      return para && `mailto:${para}${extra ? `?${extra}` : ''}`;
    },
  },
  maps: {
    nombre: 'Ubicación',
    campos: [{ id: 'lugar', etiqueta: 'Dirección, lugar o coordenadas', ejemplo: 'Macroplaza, Monterrey', necesario: true, ayuda: 'También sirven coordenadas, por ejemplo 25.6693, -100.3098.' }],
    armar: (v) => limpio(v.lugar) && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(limpio(v.lugar))}`,
  },
  event: {
    nombre: 'Evento',
    campos: [
      { id: 'titulo', etiqueta: 'Nombre del evento', ejemplo: 'Junta de equipo', necesario: true },
      { id: 'inicio', etiqueta: 'Empieza', tipo: 'datetime-local', necesario: true },
      { id: 'fin', etiqueta: 'Termina', tipo: 'datetime-local' },
      { id: 'lugar', etiqueta: 'Lugar', ejemplo: 'Sala 2' },
      { id: 'notas', etiqueta: 'Notas', tipo: 'textarea', ejemplo: 'Llevar laptop' },
    ],
    revisar: (v) => (v.inicio && v.fin && v.fin <= v.inicio ? 'El evento termina antes de empezar.' : ''),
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
  for (const { id } of TIPOS[tipo].campos) if (datos[id]) valores[id] = datos[id];
  return { tipo, valores, datos };
}

export const escribirEnlace = (tipo, valores, estilo = {}) =>
  `#${[tipo, ...Object.entries({ ...valores, ...estilo }).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`)].join('&')}`;
