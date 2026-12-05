/* =========================== WHATSAPP DE PÍDELE: MENÚ DE AYUDA (archivo aparte, 1.0) ===========================
 * Va en su propio archivo de Apps Script ("WhatsApp"), junto a Code.gs, Concurso y Almacen.
 * Los códigos que manda la app (PIDELE 123456, CLAVE 123456, TEL 123456) siguen igual. Lo demás contesta con un menú:
 * 1 factura · 2 contraseña · 3 monedero · 4 pedido · 5 hablar con una persona.
 */
(function () {
  const orig = ACCIONES.whatsappEntrante; if (typeof orig !== 'function' || orig._menu) return;
  const f = function (d) {
    const secreto = props_().getProperty('WA_SECRETO');
    if (!secreto || secreto.length < 20 || !igualSeguro_(String(d.secreto || ''), secreto)) throw new Error('No autorizado');
    const texto = String(d.texto || '').trim(), de = limpiaTel_(d.de);
    if (texto.length > 1000) return { respuesta: '', noEsAqui: true };
    // los códigos de la app: los atiende Code.gs; al de contraseña se le cambia la contestación
    if (/CLAVE\D*\d{6}/i.test(texto)) {
      const r = orig(d), m = texto.match(/CLAVE\D*(\d{6})/i);
      if (r && /^✅ Listo\./.test(r.respuesta || '')) r.respuesta = '✅ ¡Listo! Ya completaste el proceso.\nRegresa a Pídele: en unos 10 segundos se abrirá sola la opción para crear tu nueva contraseña.\n(Si no se abre, entra con la contraseña temporal ' + m[1] + ').';
      return r;
    }
    if (/\bTEL\D*\d{6}/i.test(texto) || /PIDELE\D*\d{6}/i.test(texto)) return orig(d);
    const u = leer_('Usuarios').filter(function (x) { return String(x.telefono) === de; })[0];
    const nom = u ? ' ' + String(u.nombre || '').split(' ')[0] : '', cache = cache_(), kH = 'wa_hum_' + de;
    const base = 'https://pidele.app/';
    // 5 · ya pidió hablar con una persona: lo que escriba se le pasa al administrador (sin menú)
    if (cache.get(kH) && !/^\s*(menu|menú|0)\s*$/i.test(texto)) {
      waAvisarAdmin_('💬 WhatsApp de ' + (u ? u.nombre : mascaraTel_(de)), texto.slice(0, 180));
      return { respuesta: '' };
    }
    const op = waOpcion_(texto);
    if (op === 1) return { respuesta: u
      ? '🧾 Tus facturas y datos fiscales están aquí:\n' + base + '?v=misfacturas\nDesde ahí puedes facturar tus tickets.'
      : '🧾 Para facturar un ticket usa el link de factura que viene en tu ticket. Si no lo tienes, pídeselo al negocio donde compraste.' };
    if (op === 2) return { respuesta: '🔑 Para cambiar tu contraseña ábrelo desde la app:\nen la pantalla de entrar toca "¿Olvidaste tu contraseña?" y sigue los pasos. Te confirmamos por aquí.' };
    if (op === 3) return { respuesta: u
      ? '👛 Tu saldo, tu cashback y tu código para pagar están en tu monedero:\n' + base + '?v=monedero'
      : 'Este número todavía no tiene cuenta en Pídele. Regístrate desde ' + base + ' y empieza a juntar cashback.' };
    if (op === 4) {
      if (!u) return { respuesta: 'Este número no tiene pedidos en Pídele. Si pediste por otro medio, escribe directo al negocio.' };
      const TXT = { NUEVO: 'recibido, esperando que el negocio lo acepte', POR_PAGAR: 'esperando tu pago', PAGO_ENVIADO: 'revisando tu pago', PROGRAMADO: 'programado', PREPARANDO: 'en preparación 👨‍🍳', LISTO: 'listo, esperando al repartidor', EN_CAMINO: 'en camino 🛵' };
      const p = leer_('Pedidos').filter(function (x) { return x.compradorId === u.id && ACTIVOS.indexOf(x.estado) >= 0; }).sort(function (a, b) { return num_(b.creado) - num_(a.creado); })[0];
      if (!p) return { respuesta: 'No tienes pedidos en curso. Aquí ves todos tus pedidos:\n' + base + '?v=pedidos\nSi algo salió mal con uno anterior, responde 5 y te ayudamos.' };
      const n = porId_('Negocios')[p.negocioId];
      return { respuesta: '📦 Tu pedido ' + (p.folio || '') + (n ? ' de ' + n.nombre : '') + ' está ' + (TXT[p.estado] || String(p.estado).toLowerCase()) + '.\nSíguelo aquí:\n' + base + '?pedido=' + p.id + '\nSi necesitas ayuda con él, responde 5.' };
    }
    if (op === 5) {
      // el número de soporte humano vive en la propiedad del script WA_SOPORTE_HUMANO (nunca en el código)
      const sop = String(props_().getProperty('WA_SOPORTE_HUMANO') || '').replace(/\D/g, '');
      waAvisarAdmin_('🙋 Piden ayuda por WhatsApp', (u ? u.nombre : 'Número sin cuenta') + ' · ' + mascaraTel_(de));
      if (sop.length >= 10) return { respuesta: '🙋 Claro. Para hablar con una persona escríbenos a este WhatsApp:\nhttps://wa.me/' + (sop.length === 10 ? '52' + sop : sop) + '\nTe atendemos lo antes posible.' };
      cache.put(kH, '1', 2 * 3600);
      return { respuesta: '🙋 Claro. Escribe tu mensaje y alguien de Pídele te contesta pronto.\n(Para volver al menú escribe MENU).' };
    }
    if (/^\s*(menu|menú|0)\s*$/i.test(texto)) cache.remove(kH);
    return { respuesta: 'Hola' + nom + ' 👋 Soy el asistente de Pídele. ¿En qué te ayudo? Responde con el número:\n1️⃣ Necesito una factura\n2️⃣ Olvidé mi contraseña\n3️⃣ Mi monedero y saldo\n4️⃣ Ayuda con un pedido\n5️⃣ Hablar con una persona' };
  };
  f._menu = true; ACCIONES.whatsappEntrante = f;
})();
/** Qué opción del menú eligió (por número o por palabra). */
function waOpcion_(t) {
  const s = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const n = s.match(/^\s*([1-5])\s*[.)️⃣]*\s*$/); if (n) return +n[1];
  if (/factur/.test(s)) return 1;
  if (/contrasen|clave|password/.test(s)) return 2;
  if (/monedero|saldo|cashback/.test(s)) return 3;
  if (/pedido|orden|donde viene|mi comida/.test(s)) return 4;
  if (/persona|humano|asesor|ayuda|soporte|queja/.test(s)) return 5;
  return 0;
}
/** Notificación en la app a los administradores. */
function waAvisarAdmin_(titulo, cuerpo) {
  try { notificar_(leer_('Usuarios').filter(function (x) { return x.rol === 'admin' && x.estado !== 'bloqueado'; }).map(function (x) { return x.id; }), titulo, cuerpo, '', 'wa-ayuda'); } catch (e) { console.warn('waAvisarAdmin: ' + e.message); }
}
