// Canal por el que los clientes nos escriben y por el que recepción les escribe.
// Si un canal se bloquea (como pasó con WhatsApp), se cambia CONTACT_CHANNEL aquí y en
// CONTACT_CHANNEL del API (/etc/ssensuum/api.env), y todo el sitio sigue funcionando igual.
//   'whatsapp' → wa.me con el mensaje listo
//   'sms'      → abre Mensajes del celular con el texto listo (funciona en iPhone y Android)
// La llamada (CALL_URL) siempre queda como respaldo.
export type ContactChannel = 'whatsapp' | 'sms';

export const CONTACT_CHANNEL: ContactChannel = 'sms';

// Número del club: 52 + 10 dígitos, y como se muestra en el sitio.
export const CONTACT_PHONE = '523329434598';
export const CONTACT_PHONE_DISPLAY = '33 2943 4598';

const COPY: Record<ContactChannel, { via: string; write: string }> = {
  whatsapp: { via: 'por WhatsApp', write: 'Escribir por WhatsApp' },
  sms: { via: 'por mensaje', write: 'Enviar mensaje' },
};

/** "por WhatsApp" / "por mensaje"…, para armar los textos del sitio. */
export const CONTACT_VIA = COPY[CONTACT_CHANNEL].via;
/** Texto del botón para escribirnos. */
export const CONTACT_WRITE = COPY[CONTACT_CHANNEL].write;

/** Llamada al club: respaldo que no depende de ninguna app. */
export const CALL_URL = `tel:+${CONTACT_PHONE}`;

function smsUrl(phone: string, message: string) {
  // "?&body=" funciona igual en iPhone y en Android.
  return `sms:+${phone}?&body=${encodeURIComponent(message)}`;
}

function waUrl(phone: string, message: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/** Enlace para que el cliente nos escriba con el mensaje listo. */
export function contactUrl(message: string) {
  if (CONTACT_CHANNEL === 'whatsapp') return waUrl(CONTACT_PHONE, message);
  return smsUrl(CONTACT_PHONE, message);
}

/** Enlace para que recepción le escriba a un cliente (celular de México a 10 dígitos). */
export function customerMessageUrl(phone10: string, message: string) {
  return CONTACT_CHANNEL === 'whatsapp' ? waUrl(`52${phone10}`, message) : smsUrl(`52${phone10}`, message);
}

export const CONTACT_MESSAGES = {
  question: 'Hola SSENSUUM, tengo una pregunta.',
  member: 'Hola, soy miembro y quiero reservar.',
  membership: 'Hola, quiero información de la membresía Private Club.',
  help: 'Hola, ¿me ayudan a elegir mi masaje?',
  therapist: (name: string) => `Hola, quiero reservar con ${name}.`,
};
