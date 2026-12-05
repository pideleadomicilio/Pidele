/* =========================== ALMACÉN POR RESTAURANTE (archivo aparte, 1.3) ===========================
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

/* =========================== 1.1 · CAMBIAR LO QUE PIDEN Y LIMPIAR "LO QUE DEJÓ LA NOCHE" =========================== */
Object.assign(ACCIONES, { almCambioArts: almCambioArts, repoQuitar: repoQuitar, repoArts: repoArts });
LECTURA.push('almCambioArts', 'repoArts');

/** Lo que hay en el almacén para mandar en lugar de lo que pidieron. */
function almCambioArts(d, u) {
  rol_(u, 'negocio');
  const p = leer_('OpPedidos').filter(function (x) { return x.id === String(d.id || ''); })[0];
  if (!p || p.tipo !== 'bodega') throw new Error('Pedido no encontrado');
  const b = leer_('InvBod').filter(function (x) { return x.id === p.destId; })[0];
  if (!invBodAcc_(u, b)) throw new Error('Solo el encargado del almacén surte este pedido');
  const A = invArts_(p.grupo), ex = invExist_(p.grupo, 'b:' + b.id);
  return { arts: Object.keys(A).map(function (k) { return A[k]; }).filter(function (a) { return a.inv; })
    .map(function (a) { return { a: a.id, n: a.nombre, u: a.u, hay: Math.round(num_(ex[a.id]) / (a.factor || 1) * 100) / 100 }; })
    .sort(function (x, y) { return (y.hay > 0) - (x.hay > 0) || x.n.localeCompare(y.n); }) };
}
/** Antes de surtir: lo que se cambió queda como el insumo nuevo (con lo que pidieron guardado en "pid"). */
(function () {
  const orig = ACCIONES.almSurtir; if (typeof orig !== 'function' || orig._almCambio) return;
  const f = function (d, u) {
    const cam = (Array.isArray(d && d.items) ? d.items : []).filter(function (x) { return x && x.cambio && num_(x.s) > 0; });
    if (cam.length) {
      const p = leer_('OpPedidos').filter(function (x) { return x.id === String(d.id || ''); })[0];
      if (p && p.tipo === 'bodega' && p.estado === 'enviado') {
        const b = leer_('InvBod').filter(function (x) { return x.id === p.destId; })[0];
        if (!invBodAcc_(u, b)) throw new Error('Solo el encargado del almacén surte este pedido');
        const its = pedItems_(p), A = invArts_(p.grupo), filas = {};
        invDe_('InvArt', p.grupo).forEach(function (a) { filas[a.id] = a; });
        cam.forEach(function (x) {
          const k = num_(x.k), i = its[k], a = A[String(x.cambio)]; if (!i || !a || a.id === i.a) return;
          its[k] = { a: a.id, n: a.nombre, c: Math.round(num_(x.s) * 100) / 100, u: a.u, pid: i.pid || { a: i.a, n: i.n, c: i.c, u: i.u } };
          const F = filas[a.id], l = F ? pedNegs_(F) : []; // que el restaurante lo tenga en su lista
          if (F && l.length && l.indexOf(p.negocioId) < 0) actualizarCeldas_('InvArt', F, { negs: l.concat([p.negocioId]).join(',') });
        });
        actualizarCeldas_('OpPedidos', p, { items: JSON.stringify(its) });
      }
    }
    return orig(d, u);
  };
  f._almCambio = true; ACCIONES.almSurtir = f;
})();

/** Insumos del restaurante (para elegir el bueno cuando uno está repetido). */
function repoArts(d, u) {
  const S = almSuc_(u, d.negocioId), A = invArts_(S.g);
  return { arts: Object.keys(A).map(function (k) { return A[k]; }).filter(function (a) { return a.inv && invUsa_(a, S.n.id); }).map(function (a) { return { a: a.id, n: a.nombre, u: a.u }; }).sort(function (x, y) { return x.n.localeCompare(y.n); }) };
}
/** "Lo que dejó la noche": quitar un insumo de la lista de hoy, dejar de usarlo aquí, juntarlo con otro o eliminarlo. */
function repoQuitar(d, u) {
  const S = almSuc_(u, d.negocioId), n = S.n, g = S.g, a = String(d.a || ''), acc = String(d.accion || 'hoy'), t = ahora_();
  const A = accesosNeg_(u).filter(function (x) { return x.n.id === n.id; })[0] || {}, jefe = !!A.dueno || (A.permisos || []).indexOf('gerente') >= 0;
  const F = invDe_('InvArt', g).filter(function (x) { return x.id === a; })[0];
  if (!F) throw new Error('No encontré ese insumo (recarga)');
  if (acc === 'neg') {
    if (!repoEsEnc_(u, n)) throw new Error('Solo el encargado, el gerente o el dueño');
    let l = pedNegs_(F);
    if (!l.length) l = leer_('Negocios').filter(function (x) { return invGrupo_(x) === g && x.estado !== 'eliminado'; }).map(function (x) { return x.id; });
    l = l.filter(function (x) { return x !== n.id; });
    if (!l.length) throw new Error('Solo se usa aquí: si está mal, elimínalo');
    actualizarCeldas_('InvArt', F, { negs: l.join(','), actualizado: t });
  } else if (acc === 'borrar') {
    if (!jefe) throw new Error('Solo el dueño o el gerente eliminan insumos');
    actualizarCeldas_('InvArt', F, { activo: 0, actualizado: t });
  } else if (acc === 'juntar') {
    if (!jefe) throw new Error('Solo el dueño o el gerente juntan insumos');
    const q = String(d.queda || ''); if (!q || q === a) throw new Error('Elige el insumo bueno');
    invJuntar_(g, q, [a], u);
  } else if (acc !== 'hoy') throw new Error('Acción no válida');
  // fuera de la lista pendiente
  const hoy = repoDia_();
  leer_('InvRepo').filter(function (x) { return x.negocioId === n.id && x.fecha < hoy && !x.enviado; }).forEach(function (x) {
    const its = parse_(x.items) || [], l2 = its.filter(function (i) { return i.a !== a; });
    if (l2.length !== its.length) actualizarCeldas_('InvRepo', x, { items: JSON.stringify(l2) });
  });
  try { almSenal_(g); } catch (e) { }
  return repoManana(d, u);
}

/* =========================== 1.2 · ALMACÉN MÁS RÁPIDO =========================== */
/* Al pedir, surtir o recibir solo cambia el aviso del almacén: se actualiza solo esa parte del aviso de la app
 * (con lo que ya estaba guardado) en lugar de releer toda la hoja de Pedidos de clientes. Si no hay aviso guardado,
 * se hace como siempre. */
function almAvisoRapido_() {
  const ids = Object.keys(_sigNegs || {}); if (!ids.length) return;
  if (!cuentaFCM_()) { ids.forEach(function (k) { delete _sigNegs[k]; }); return; }
  const cache = CacheService.getScriptCache(), docs = {}, guardar = {};
  ids.forEach(function (nid) {
    const k = 'avapp_' + (typeof _ciu !== 'undefined' && _ciu ? _ciu.id : '') + '_' + nid, prev = cache.get(k); if (!prev) return; // sin aviso guardado: va por el camino completo
    let o; try { o = JSON.parse(prev); } catch (e) { return; }
    try { o.a = almHuella_(nid); } catch (e) { return; }
    const f = JSON.stringify(o); delete _sigNegs[nid];
    if (f === prev) return;
    docs['negocios/' + nid + '/avisos/app'] = o; guardar[k] = f;
  });
  if (!Object.keys(docs).length) return;
  try { fsEscribir_(docs); Object.keys(guardar).forEach(function (k) { cache.put(k, guardar[k], 21600); }); } catch (e) { console.error('aviso almacén: ' + e.message); }
}
['almPedir', 'almSurtir', 'almRecibir', 'repoEnviar', 'repoQuitar'].forEach(function (nombre) {
  const orig = ACCIONES[nombre]; if (typeof orig !== 'function' || orig._almRapido) return;
  const f = function (d, u) { const r = orig(d, u); try { almAvisoRapido_(); } catch (e) { console.warn('almAvisoRapido: ' + e.message); } return r; };
  f._almRapido = true; ACCIONES[nombre] = f;
});

/* =========================== 1.3 · INSUMOS APAGADOS (para el recordatorio de la burbuja "!") =========================== */
Object.assign(ACCIONES, { invApagados: invApagados });
LECTURA.push('invApagados');
function invApagados(d, u) {
  rol_(u, 'negocio');
  const nid = String(d.negocioId || ''), n = porId_('Negocios')[nid];
  if (!n || !accesoNeg_(u, nid) || !invActivo_(n)) return { l: [] };
  const g = invGrupo_(n), f = invFila_(g, nid), ag = f ? parseObj_(f.agot) || {} : {}, arts = invArts_(g);
  const ks = Object.keys(ag).filter(function (k) { return ag[k] && ag[k].e === 'agotado' && arts[k]; }); if (!ks.length) return { l: [] };
  const P = leer_('Productos').filter(function (p) { return p.negocioId === nid && p.disponible !== 'eliminado' && (p.agotInv || p.varx); });
  return { l: ks.map(function (k) {
    const prods = P.filter(function (p) { if ((parse_(p.agotInv) || []).indexOf(k) >= 0) return true; const vx = varx_(p); return Object.keys(vx).some(function (v) { return (vx[v].ai || []).indexOf(k) >= 0; }); }).map(function (p) { return p.nombre; });
    return { a: k, n: arts[k].nombre, u: arts[k].u, ts: num_(ag[k].ts), por: ag[k].por || '', prods: prods };
  }).sort(function (a, b) { return a.ts - b.ts; }) };
}
