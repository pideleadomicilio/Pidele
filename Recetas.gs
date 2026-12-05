/* =========================== RECETAS POR ÁREA (archivo aparte, 1.0) ===========================
 * Va en su propio archivo de Apps Script ("Recetas"), junto a Code.gs, Concurso y Almacen.
 * Quién arma y cambia las recetas: el dueño y el gerente, todas; el área Cocina, lo que no es de barra;
 * el área Barra, las categorías que se preparan en barra. Los demás solo las consultan.
 * Nombres, precios, fotos y agotados siguen con el permiso "Menú", como siempre.
 */
Object.assign(ACCIONES, { recetasDatos: recetasDatos, recetaGuardar: recetaGuardar });
ACC_PROPIAS.push('recetasDatos', 'recetaGuardar');
LECTURA.push('recetasDatos');

/** 'cocina' | 'barra' | '' según el área de la persona (o su puesto, si no tiene área). */
function recArea_(uid, n) {
  let a = '';
  try { a = String(repoMiArea_({ id: uid }, n) || ''); } catch (e) { a = ''; }
  if (!a) { const p = leer_('Personal').filter(function (x) { return x.negocioId === n.id && x.usuarioId === uid; })[0]; a = p ? String(p.opArea || p.puesto || '') : ''; }
  a = a.toLowerCase();
  return /cocin|coc\b|chef|parrill|plancha|freid/.test(a) ? 'cocina' : /barra|\bbar\b|caf[eé]|barist|bebid/.test(a) ? 'barra' : '';
}
function recBarraCats_(n) { return (parse_(n.barraCats) || []).map(String); }
function recEsBarra_(p, n) { return recBarraCats_(n).indexOf(String(p.categoria || 'General')) >= 0; }
/** Quién es y qué puede: { n, todo, area } */
function recAcceso_(u, nid) {
  rol_(u, 'negocio');
  const A = accesosNeg_(u).filter(function (x) { return x.n.id === String(nid || ''); })[0];
  if (!A) throw new Error('No tienes acceso a ese negocio');
  const todo = !!A.dueno || (A.permisos || []).indexOf('gerente') >= 0;
  return { n: A.n, todo: todo, dueno: !!A.dueno, area: todo ? '' : A.disp === 'cocina' || A.disp === 'barra' ? A.disp : recArea_(u.id, A.n) }; // la tableta de cocina o de barra también
}
function recPuede_(X, p) { return X.todo || (X.area === 'barra' ? recEsBarra_(p, X.n) : X.area === 'cocina' ? !recEsBarra_(p, X.n) : false); }

/** Los productos con su receta, los insumos y (para el dueño) quién arma las recetas en cada negocio. */
function recetasDatos(d, u) {
  const X = recAcceso_(u, d.negocioId), n = X.n, G = leer_('Grupos').filter(function (g) { return g.negocioId === n.id; });
  const prods = leer_('Productos').filter(function (p) { return p.negocioId === n.id && p.disponible !== 'eliminado' && !esServicio_(p); }).map(function (p) {
    const nm = prodNombresRec_(p, G);
    return { id: p.id, nombre: p.nombre, categoria: p.categoria || 'General', precio: num_(p.precio), barra: recEsBarra_(p, n),
      variantes: (parse_(p.variantes) || []).filter(function (v) { return v && v.nombre; }).map(function (v) { return { nombre: String(v.nombre), precio: num_(v.precio) }; }),
      exs: nm.exs, ops: nm.ops, receta: parseObj_(p.receta) || null, desech: parse_(p.desech) || [], puede: recPuede_(X, p) };
  }).sort(function (a, b) { return String(a.categoria).localeCompare(String(b.categoria)) || String(a.nombre).localeCompare(String(b.nombre)); });
  let arts = [];
  if (invActivo_(n)) {
    const A = invArts_(invGrupo_(n)), cl = {};
    invDe_('InvArt', invGrupo_(n)).forEach(function (f) { cl[f.id] = String(f.clase || ''); });
    arts = Object.keys(A).map(function (k) { return A[k]; }).filter(function (a) { return a.inv && invUsa_(a, n.id); })
      .map(function (a) { return { id: a.id, nombre: a.nombre, u: a.u, base: a.base, factor: a.factor, tipo: a.tipo, cb: Math.round(num_(a.cb) * 10000) / 10000, des: cl[a.id] === 'desechable' || /desechab|empaque|bolsa/i.test(a.categoria || '') }; })
      .sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
  }
  const o = { activo: invActivo_(n), todo: X.todo, area: X.area, productos: prods, arts: arts };
  if (X.dueno) { // quién arma las recetas en cada uno de sus negocios
    const g = invGrupo_(n);
    o.quien = leer_('Negocios').filter(function (x) { return invGrupo_(x) === g && x.estado !== 'eliminado'; }).map(function (x) {
      const q = { id: x.id, nombre: x.nombre, cocina: [], barra: [], sin: [] };
      personalDe_(x.id).forEach(function (p) {
        if (!p.usuarioId || String(p.activo) === '0' || String(p.usuarioId) === String(x.usuarioId)) return;
        const A2 = accesosNeg_({ id: p.usuarioId, rol: 'negocio' }).filter(function (y) { return y.n.id === x.id; })[0];
        if (A2 && (A2.permisos || []).indexOf('gerente') >= 0) return; // el gerente ya puede todo
        const a = recArea_(p.usuarioId, x), nom = String(p.nombre || '').trim();
        (a === 'cocina' ? q.cocina : a === 'barra' ? q.barra : q.sin).push(nom);
      });
      return q;
    });
  }
  return o;
}

/** Guarda la receta (ingredientes por variante, extras y opciones) y los desechables de un producto. */
function recetaGuardar(d, u) {
  const X = recAcceso_(u, d.negocioId), n = X.n;
  const p = leer_('Productos').filter(function (x) { return x.id === String(d.productoId || '') && x.negocioId === n.id; })[0];
  if (!p) throw new Error('No encontré el producto (recarga)');
  if (!recPuede_(X, p)) throw new Error(X.area ? 'Esta receta la arma ' + (recEsBarra_(p, n) ? 'la barra' : 'la cocina') : 'Pide al dueño que te asigne tu área (Cocina o Barra) para armar recetas');
  const lim = function (l) { return (Array.isArray(l) ? l : []).filter(function (x) { return x && x.a && num_(x.c) > 0; }).slice(0, 60).map(function (x) { return { a: String(x.a), c: Math.round(num_(x.c) * 1000) / 1000 }; }); };
  const r0 = d.receta || {}, r = { b: lim(r0.b), v: {}, x: {}, o: {} };
  ['v', 'x', 'o'].forEach(function (k) { Object.keys(r0[k] || {}).slice(0, 60).forEach(function (nm) { const l = lim(r0[k][nm]); if (l.length) r[k][txt_(nm, 60)] = l; }); });
  const vacia = !r.b.length && !Object.keys(r.v).length && !Object.keys(r.x).length && !Object.keys(r.o).length;
  const de = (Array.isArray(d.desech) ? d.desech : []).filter(function (x) { return x && x.a && num_(x.c) > 0; }).slice(0, 40)
    .map(function (x) { const o = { a: String(x.a), c: Math.round(num_(x.c) * 1000) / 1000, ll: !!x.ll }; if (x.v) o.v = txt_(x.v, 60); return o; });
  actualizarCeldas_('Productos', p, { receta: vacia ? '' : JSON.stringify(r), desech: de.length ? JSON.stringify(de) : '' });
  tocarNegocio_(n, true);
  return { ok: true, receta: vacia ? null : r, desech: de };
}
