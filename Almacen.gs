/* =========================== ALMACÉN POR RESTAURANTE (archivo aparte, 1.0) ===========================
 * Va en su propio archivo de Apps Script ("Almacen"), junto a Code.gs y Concurso, para no mezclarse con ellos.
 * 1) Una sola vez: cada insumo queda en el restaurante donde tiene captura (existencias, conteos, compras, salidas,
 *    capturas o recetas). Lo que no tiene captura en ningún lado se borra (se desactiva; no se pierde el historial).
 * 2) Desde ahora: todo insumo nuevo queda solo en el restaurante donde se capturó; si en el otro capturan uno con el
 *    mismo nombre, se agrega también ahí (cada restaurante lleva sus propias existencias).
 */
Object.assign(ACCIONES, { invSepararVer: function (d, u) { return invSeparar_(d, u, false); }, invSepararAplicar: function (d, u) { return invSeparar_(d, u, true); } });
LECTURA.push('invSepararVer');

/** Solo el dueño. Devuelve el grupo (catálogo compartido) y sus restaurantes. */
function almSepAcceso_(u, nid) {
  rol_(u, 'negocio');
  const A = accesosNeg_(u).filter(function (x) { return x.n.id === String(nid || ''); })[0];
  if (!A || !A.dueno) throw new Error('Solo el dueño separa el inventario por restaurante');
  const g = invGrupo_(A.n), negs = leer_('Negocios').filter(function (n) { return invGrupo_(n) === g && n.estado !== 'eliminado'; });
  return { g: g, negs: negs };
}
/** En qué restaurantes tiene captura cada insumo. */
function almHuellas_(g, ids) {
  const H = {}, add = function (a, l) { if (a && ids.indexOf(l) >= 0) { H[a] = H[a] || {}; H[a][l] = 1; } };
  const llaves = function (o, l) { Object.keys(o || {}).forEach(function (k) { add(k, l); }); };
  leer_('InvExist').filter(function (f) { return f.grupo === g; }).forEach(function (f) { llaves(parse_(f.exist), f.lugar); llaves(parseObj_(f.contado), f.lugar); llaves(parseObj_(f.lotes), f.lugar); });
  leer_('InvMov').filter(function (m) { return m.grupo === g; }).forEach(function (m) { llaves(parse_(m.det), m.lugar); });
  leer_('InvCaptura').filter(function (c) { return c.grupo === g; }).forEach(function (c) { (parse_(c.nuevos) || []).concat(parse_(c.existentes) || []).forEach(function (z) { add(z && z.a, c.lugar); }); });
  const usa = function (l, nid) { (l || []).forEach(function (x) { add(x && x.a, nid); }); };
  leer_('Productos').filter(function (p) { return ids.indexOf(p.negocioId) >= 0 && p.disponible !== 'eliminado' && (p.receta || p.desech || p.pzLig); }).forEach(function (p) {
    const rc = parseObj_(p.receta); if (rc) { usa(rc.b, p.negocioId); ['v', 'x', 'o'].forEach(function (k) { Object.keys(rc[k] || {}).forEach(function (n) { usa(rc[k][n], p.negocioId); }); }); }
    const de = parse_(p.desech); if (Array.isArray(de)) usa(de, p.negocioId);
    const pz = parseObj_(p.pzLig); if (pz) Object.keys(pz).forEach(function (k) { add(pz[k], p.negocioId); });
  });
  return H;
}
/** ¿Tiene algo en un almacén central (bodega)? */
function almEnBodega_(g) {
  const B = {}, llaves = function (o) { Object.keys(o || {}).forEach(function (k) { B[k] = 1; }); };
  leer_('InvExist').filter(function (f) { return f.grupo === g && /^b:/.test(f.lugar); }).forEach(function (f) { llaves(parse_(f.exist)); llaves(parseObj_(f.contado)); });
  leer_('InvMov').filter(function (m) { return m.grupo === g && /^b:/.test(m.lugar); }).forEach(function (m) { llaves(parse_(m.det)); });
  return B;
}
/** d: { negocioId, base (restaurante para lo que solo está en el almacén), conservar: [ids que no se borran] } */
function invSeparar_(d, u, aplicar) {
  const A = almSepAcceso_(u, d.negocioId), g = A.g, ids = A.negs.map(function (n) { return n.id; });
  if (ids.length < 2) throw new Error('Solo tienes un restaurante: no hay nada que separar');
  const base = ids.indexOf(String(d.base || '')) >= 0 ? String(d.base) : String(d.negocioId), conservar = Array.isArray(d.conservar) ? d.conservar.map(String) : [];
  const arts = invDe_('InvArt', g), H = almHuellas_(g, ids), Bod = almEnBodega_(g);
  // un preparado que se usa en un restaurante lleva ahí sus ingredientes
  arts.forEach(function (a) { const pr = parseObj_(a.prod); if (a.tipo === 'prep' && pr && H[a.id]) (pr.usa || []).forEach(function (x) { if (x && x.a) { H[x.a] = H[x.a] || {}; Object.keys(H[a.id]).forEach(function (l) { H[x.a][l] = 1; }); } }); });
  const R = { porNeg: {}, ambos: 0, almacen: 0, yaTenian: 0, borrar: [], cambios: 0, total: arts.length };
  A.negs.forEach(function (n) { R.porNeg[n.id] = { nombre: n.nombre, solo: 0 }; });
  const t = ahora_();
  arts.forEach(function (a) {
    if (pedNegs_(a).length) { R.yaTenian++; return; } // el dueño ya eligió dónde se usa
    let donde = Object.keys(H[a.id] || {}), ch = null;
    if (!donde.length && (Bod[a.id] || conservar.indexOf(a.id) >= 0)) { donde = [base]; if (Bod[a.id]) R.almacen++; }
    if (!donde.length) { R.borrar.push({ id: a.id, nombre: a.nombre }); ch = { activo: 0, actualizado: t }; }
    else {
      if (donde.length === ids.length) R.ambos++; else if (donde.length === 1) R.porNeg[donde[0]].solo++; else R.ambos++;
      ch = { negs: donde.join(','), actualizado: t };
    }
    if (aplicar) { actualizarCeldas_('InvArt', a, ch); R.cambios++; }
  });
  R.borrar.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
  R.aplicado = !!aplicar; R.base = base;
  return R;
}

/* ---- Desde ahora: lo nuevo queda en el restaurante donde se capturó ---- */
function almSepLugar_(d) {
  if (d.id) { const x = leer_('InvCaptura').filter(function (c) { return c.id === String(d.id); })[0]; if (x) return x.lugar; }
  const l = String(d.negocioId || d.lugar || '');
  return /^b:/.test(l) ? '' : l;
}
function almSepNombres_(d) {
  const l = [d.nombre];
  (Array.isArray(d.lineas) ? d.lineas : []).forEach(function (x) { if (x) l.push(x.nombre, x.nuevo && x.nuevo.nombre); });
  (Array.isArray(d.filas) ? d.filas : []).forEach(function (x) { if (x) l.push(x.nombre); });
  return l.filter(function (x) { return x && String(x).trim(); }).map(function (x) { return pedNorm_(String(x)); });
}
function almSepEnvolver_(nombre) {
  const orig = ACCIONES[nombre]; if (typeof orig !== 'function' || orig._almSep) return;
  const f = function (d, u) {
    d = d || {};
    let lugar = '', g = '';
    try { lugar = almSepLugar_(d); const n = lugar ? porId_('Negocios')[lugar] : null; g = n ? invGrupo_(n) : ''; } catch (e) { lugar = ''; }
    const t0 = ahora_() - 1000;
    if (lugar && g) { // el mismo nombre ya existe solo en el otro restaurante: se agrega también aquí
      const ks = almSepNombres_(d);
      if (ks.length) invDe_('InvArt', g).forEach(function (a) { const l = pedNegs_(a); if (l.length && l.indexOf(lugar) < 0 && ks.indexOf(pedNorm_(a.nombre)) >= 0) actualizarCeldas_('InvArt', a, { negs: l.concat([lugar]).join(',') }); });
    }
    const r = orig(d, u);
    if (lugar && g) { try { leer_('InvArt').filter(function (a) { return a.grupo === g && !String(a.negs || '') && num_(a.creado) >= t0; }).forEach(function (a) { actualizarCeldas_('InvArt', a, { negs: lugar }); }); } catch (e) { console.warn('Almacen: ' + e.message); } }
    return r;
  };
  f._almSep = true; ACCIONES[nombre] = f;
}
['almArtNuevo', 'invCapturar', 'invCompra', 'invEmpCfg', 'invPiezasAplicar', 'invImportar'].forEach(almSepEnvolver_);
