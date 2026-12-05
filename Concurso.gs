/* =========================== CONCURSO DE FIN DE AÑO (archivo aparte, 2.0 · un solo concurso para todos tus negocios) ===========================
 * Va en su propio archivo de Apps Script ("Concurso"), junto a Code.gs, para no mezclarse con él.
 * El dueño asigna un regalo a cada persona; cada quien elige una caja del tablero y descubre el suyo.
 * Solo el dueño ve las asignaciones antes de que se abran.
 */
TABLAS.Concurso = ['id', 'negocioId', 'titulo', 'mensaje', 'abre', 'asign', 'cajas', 'nCajas', 'estado', 'avisado', 'creado', 'actualizado'];
Object.assign(ACCIONES, { concursoVer: concursoVer, concursoAbrir: concursoAbrir, concursoGuardar: concursoGuardar, concursoAvisar: concursoAvisar, concursoMios: concursoMios });
ACC_PROPIAS.push('concursoVer', 'concursoAbrir', 'concursoMios');
LECTURA.push('concursoVer', 'concursoMios');

function concursoHoja_() {
  if (concursoHoja_.ok) return; concursoHoja_.ok = true;
  try { const ss = ss_(); if (!ss || !ss.getSheetByName) return; if (!ss.getSheetByName('Concurso')) { const sh = ss.insertSheet('Concurso'); sh.appendRow(TABLAS.Concurso); sh.setFrozenRows(1); } } catch (e) { console.warn('Concurso: ' + e.message); }
}
/* 2.0 · UN SOLO CONCURSO PARA TODOS LOS NEGOCIOS DEL DUEÑO: se guarda con negocioId = 'G:' + dueño.
 * Si ya había concursos por negocio, se juntan en uno (asignaciones y cajas abiertas se conservan). */
function concGrupo_(nid) {
  const n = porId_('Negocios')[String(nid || '')]; if (!n) return null;
  const g = String(n.usuarioId || ''), negs = leer_('Negocios').filter(function (x) { return String(x.usuarioId || '') === g && x.estado !== 'eliminado' && x.estado !== 'rechazado'; });
  return { g: g, clave: 'G:' + g, negs: negs, ids: negs.map(function (x) { return x.id; }) };
}
/** El equipo de todos sus negocios (quien está en dos aparece una vez, con los dos negocios). */
function concPersonal_(G) {
  const m = {}, orden = [];
  G.negs.forEach(function (n) { personalDe_(n.id).forEach(function (p) { if (!p.usuarioId) return; if (!m[p.usuarioId]) { m[p.usuarioId] = { uid: p.usuarioId, nombre: p.nombre, negs: [] }; orden.push(p.usuarioId); } if (m[p.usuarioId].negs.indexOf(n.nombre) < 0) m[p.usuarioId].negs.push(n.nombre); }); });
  return orden.map(function (k) { return m[k]; });
}
function concursoDe_(nid, escribir) {
  concursoHoja_();
  const G = concGrupo_(nid); if (!G) return null;
  const vivos = leer_('Concurso').filter(function (c) { return c.estado !== 'borrado' && c.estado !== 'juntado'; });
  const uno = vivos.filter(function (c) { return c.negocioId === G.clave; }).sort(function (a, b) { return num_(b.creado) - num_(a.creado); })[0];
  if (uno) return uno;
  const viejos = G.ids.map(function (id) { return vivos.filter(function (c) { return c.negocioId === id; }).sort(function (a, b) { return num_(b.creado) - num_(a.creado); })[0]; }).filter(Boolean);
  if (!viejos.length) return null;
  viejos.sort(function (a, b) { return num_(b.actualizado) - num_(a.actualizado); });
  const base = viejos[0], asign = [], ya = {}, cajas = {}, enCaja = {};
  viejos.forEach(function (c) { (parse_(c.asign) || []).forEach(function (a) { if (!ya[a.uid]) { ya[a.uid] = 1; asign.push(a); } }); });
  viejos.forEach(function (c) { const cj = parse_(c.cajas) || {}; Object.keys(cj).forEach(function (k) { const x = cj[k]; if (enCaja[x.uid]) return; enCaja[x.uid] = 1; cajas[cajas[k] ? k + '~' + x.uid : k] = x; /* si dos ya habían elegido la misma caja (en concursos distintos), se quedan los dos en ella */ }); });
  const maxI = Object.keys(cajas).reduce(function (m, k) { return Math.max(m, parseInt(k, 10) + 1); }, 0);
  const o = { negocioId: G.clave, asign: JSON.stringify(asign), cajas: JSON.stringify(cajas), nCajas: Math.max(16, Math.ceil(Math.max(asign.length, maxI) / 4) * 4),
    estado: viejos.some(function (c) { return c.estado === 'activo'; }) ? 'activo' : base.estado, avisado: viejos.reduce(function (m, c) { return Math.max(m, num_(c.avisado)); }, 0) || '', actualizado: ahora_() };
  if (!escribir) return Object.assign({}, base, o);
  actualizarCeldas_('Concurso', base, o); Object.assign(base, o);
  viejos.slice(1).forEach(function (c) { actualizarCeldas_('Concurso', c, { estado: 'juntado', actualizado: ahora_() }); });
  return base;
}
/** ¿Es dueño de alguno de esos negocios? */
function concursoDueno_(u, nid) {
  const G = concGrupo_(nid); if (!G) return false;
  return accesosNeg_(u).some(function (x) { return x.dueno && G.ids.indexOf(x.n.id) >= 0; });
}
/** Lo que ve cada quien: el tablero (cajas abiertas con nombre y regalo) y si ya abrió la suya. El dueño además ve todo. */
function concursoVista_(c, u, dueno, per) {
  const negDe = {}; (per || []).forEach(function (p) { negDe[p.uid] = p.negs.join(' y '); });
  const asign = parse_(c.asign) || [], cajas = parse_(c.cajas) || {}, n = Math.max(16, num_(c.nCajas) || 16);
  const mia = asign.filter(function (a) { return a.uid === u.id; })[0] || null, miCaja = Object.keys(cajas).filter(function (k) { return cajas[k].uid === u.id; })[0];
  const o = { id: c.id, titulo: c.titulo, mensaje: c.mensaje, abre: num_(c.abre), abierto: num_(c.abre) <= ahora_(), nCajas: n,
    cajas: Object.keys(cajas).map(function (k) { return { i: parseInt(k, 10), nombre: cajas[k].nombre, premio: cajas[k].premio, ts: cajas[k].ts, neg: negDe[cajas[k].uid] || '' }; }),
    invitado: !!mia, yaAbri: miCaja != null, miCaja: miCaja != null ? parseInt(miCaja, 10) : null, miPremio: miCaja != null ? cajas[miCaja].premio : null };
  if (dueno) o.asign = asign.map(function (a) { const k = Object.keys(cajas).filter(function (x) { return cajas[x].uid === a.uid; })[0]; return { uid: a.uid, nombre: a.nombre, premio: a.premio, abrio: k != null, caja: k != null ? parseInt(k, 10) : null, neg: negDe[a.uid] || '' }; });
  return o;
}
function concursoVer(d, u) {
  const nid = String(d.negocioId || ''), G = concGrupo_(nid); if (!G) throw new Error('Negocio no encontrado');
  const c = concursoDe_(nid, false), dueno = concursoDueno_(u, nid), per = concPersonal_(G);
  if (!dueno && !per.some(function (p) { return p.uid === u.id; })) throw new Error('Este concurso es para el equipo');
  const o = { dueno: dueno, negocios: G.negs.map(function (n) { return n.nombre; }), concurso: c ? concursoVista_(c, u, dueno, per) : null };
  if (dueno) o.personal = per;
  return o;
}
/** Para la burbuja de invitación: en qué negocios tengo un regalo sin abrir. */
function concursoMios(d, u) {
  concursoHoja_();
  const vistos = {}, pend = [];
  leer_('Personal').filter(function (p) { return p.usuarioId === u.id && String(p.activo) !== '0'; }).forEach(function (p) {
    const G = concGrupo_(p.negocioId); if (!G || vistos[G.clave]) return; vistos[G.clave] = 1;
    const c = concursoDe_(p.negocioId, false); if (!c || c.estado !== 'activo' || num_(c.abre) > ahora_()) return;
    const v = concursoVista_(c, u, false); if (v.invitado && !v.yaAbri) pend.push({ negocioId: p.negocioId, titulo: c.titulo });
  });
  return { pend: pend };
}
/** Cada quien abre UNA caja: le sale el regalo que el dueño le asignó. */
function concursoAbrir(d, u) {
  const nid = String(d.negocioId || ''), c = concursoDe_(nid, true), per = concPersonal_(concGrupo_(nid));
  if (!c || c.estado !== 'activo') throw new Error('El concurso no está activo');
  if (num_(c.abre) > ahora_()) throw new Error('Todavía no se abre el concurso');
  const asign = parse_(c.asign) || [], cajas = parse_(c.cajas) || {}, n = Math.max(16, num_(c.nCajas) || 16), i = Math.floor(num_(d.caja));
  const mia = asign.filter(function (a) { return a.uid === u.id; })[0];
  if (!mia) throw new Error('No encontramos tu invitación a este concurso');
  const ya = Object.keys(cajas).filter(function (k) { return cajas[k].uid === u.id; })[0];
  if (ya != null) return { ok: true, ya: true, caja: parseInt(ya, 10), premio: cajas[ya].premio, concurso: concursoVista_(c, u, false, per) };
  if (!(i >= 0 && i < n)) throw new Error('Caja inválida');
  if (cajas[i]) throw new Error('Esa caja ya la abrió ' + String(cajas[i].nombre || '').split(' ')[0] + '. Elige otra.');
  cajas[i] = { uid: u.id, nombre: mia.nombre, premio: mia.premio, ts: ahora_() };
  actualizarCeldas_('Concurso', c, { cajas: JSON.stringify(cajas), actualizado: ahora_() }); c.cajas = JSON.stringify(cajas);
  try { const neg = porId_('Negocios')[nid]; if (neg) notificar_([String(neg.usuarioId)], '🎁 ' + String(mia.nombre).split(' ')[0] + ' abrió su regalo', 'Caja ' + (i + 1) + ': ' + mia.premio, '?ir=concurso&n=' + nid, 'conc' + c.id); } catch (e) { }
  return { ok: true, caja: i, premio: mia.premio, concurso: concursoVista_(c, u, false, per) };
}
/** El dueño arma o cambia el concurso: título, mensaje, cuándo abre y el regalo de cada persona. */
function concursoGuardar(d, u) {
  const nid = String(d.negocioId || ''); if (!concursoDueno_(u, nid)) throw new Error('Solo el dueño arma el concurso');
  const G = concGrupo_(nid), per = {}; concPersonal_(G).forEach(function (p) { per[p.uid] = p.nombre; });
  const asign = (Array.isArray(d.asign) ? d.asign : []).slice(0, 100).map(function (a) { const uid = String(a.uid || ''); return per[uid] && String(a.premio || '').trim() ? { uid: uid, nombre: per[uid], premio: txt_(a.premio, 80) } : null; }).filter(Boolean);
  if (!asign.length) throw new Error('Asigna al menos un regalo');
  let c = concursoDe_(nid, true); const t = ahora_(), cajas = c ? parse_(c.cajas) || {} : {};
  Object.keys(cajas).forEach(function (k) { const a = asign.filter(function (x) { return x.uid === cajas[k].uid; })[0]; if (a) cajas[k].premio = a.premio; }); // si ya abrió, se respeta su caja
  const o = { titulo: txt_(d.titulo, 60) || '🎄 Regalo de Navidad', mensaje: txt_(d.mensaje, 300), abre: num_(d.abre) || t, asign: JSON.stringify(asign), cajas: JSON.stringify(cajas),
    nCajas: Math.max(16, Math.ceil(Math.max(asign.length, Object.keys(cajas).reduce(function (m, k) { return Math.max(m, parseInt(k, 10) + 1); }, 0)) / 4) * 4), estado: d.estado === 'pausado' ? 'pausado' : 'activo', actualizado: t };
  if (c) actualizarCeldas_('Concurso', c, o); else { c = Object.assign({ id: id_('CO'), negocioId: G.clave, avisado: '', creado: t }, o); insertar_('Concurso', c); }
  return concursoVer(d, u);
}
/** Manda la invitación a quienes tienen regalo y aún no abren. */
function concursoAvisar(d, u) {
  const nid = String(d.negocioId || ''); if (!concursoDueno_(u, nid)) throw new Error('Solo el dueño manda las invitaciones');
  const c = concursoDe_(nid, true); if (!c) throw new Error('Primero arma el concurso');
  const asign = parse_(c.asign) || [], cajas = parse_(c.cajas) || {}, abiertos = {}; Object.keys(cajas).forEach(function (k) { abiertos[cajas[k].uid] = 1; });
  const uids = asign.filter(function (a) { return !abiertos[a.uid]; }).map(function (a) { return a.uid; });
  if (uids.length) notificar_(uids, String(c.titulo || '🎄 Tienes una invitación'), String(c.mensaje || 'Tenemos un regalo especial para ti. Elige tu caja y descúbrelo.').slice(0, 180), '?ir=concurso&n=' + nid, 'conc' + c.id);
  actualizarCeldas_('Concurso', c, { avisado: ahora_() });
  return { ok: true, avisados: uids.length };
}
