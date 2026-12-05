# Bitácora de cambios pendientes de publicar


**Regla:** cada cambio se le muestra a Pavel con imágenes y solo se publica lo que él aprueba. Estado: ⏳ esperando aprobación · ✅ aprobado.
Publicación diaria: 11:00 pm (America/Mazatlan). Urgentes: al momento.

## Para la publicación del 4 dic 2026 (web 3.8.1, sobre la 3.8.0 que se subió a main · servidor sin cambios)
1. ✅ **Pedidos y Cobrar del panel del dueño abren la caja completa** (Pedidos → Mesas y pedidos; Cobrar → Vender).
   - Mueve: el dueño ya no ve la caja en modo mesero ni "Mis ventas" (queda "Mi turno"). Gerentes, cajeros y meseros sin cambio.
2. ✅ **El efectivo que cobra el dueño queda "por entregar a caja"**, como el de un mesero.
   - Mueve: ya no entra directo al cajón; sale en "Efectivo por entregar" y en el corte como "sin entregar" si no se registró la entrega. Desde la tableta de caja (cuenta de equipo) o si el dueño abrió la caja, entra directo como antes.
3. ✅ **🎁 Regalos de fin de año** (nuevo, web 3.8.3: cajas con moño, nieve, revelación con rayos y confeti en toda la pantalla + archivo de servidor aparte `Concurso.gs`).
   - El dueño, en Más → Tu equipo y tu dinero → 🎁 Regalos de fin de año, asigna un regalo a cada persona, escribe el mensaje y la hora de apertura, y manda las invitaciones.
   - Cada quien ve la burbuja "🎁 ¡Tienes un regalo!", abre el tablero de 16 cajas, elige una y le sale su regalo; la caja queda con su nombre y premio. Solo una caja por persona. Al dueño le llega aviso de cada caja abierta.
   - Mueve: nada. Se agrega un botón en el Más del dueño y la burbuja solo aparece a quien tiene regalo sin abrir.
   - Servidor: archivo nuevo `Concurso.gs` (se agrega junto a Code.gs, no lo reemplaza).
4. ✅ **Cambiar de negocio sin salir de la pantalla** (web 3.8.4): el selector de la barra verde deja en la misma pantalla con el otro negocio; si ese negocio no tiene la función, va a Inicio con aviso.
5. ✅ **Selector de negocio en la Caja** para el dueño con varios negocios (nombre del negocio con ▾ en la barra de la caja, completa y fácil).
6. ✅ **Personal → Todos con pestañas Hoy · Nómina · Aguinaldo**: totales de todos los negocios, pagar a todos o solo un negocio (cada negocio registra su propio pago), fichas de todos; aguinaldo de todos con pagar a todos o por negocio y "Ajustar montos o días".

## Para la publicación del 4 dic 2026, 11 pm (web 3.8.5 · servidor sin cambios)
7. ✅ **Aguinaldo redondeado a múltiplos de $50** (2,240 → 2,250; 2,013 → 2,000; justo a la mitad sube: 1,875 → 1,900), en el aguinaldo de cada negocio y en Personal → Todos; se paga el monto redondeado.
   - Mueve: nada más. Cada persona muestra el cálculo exacto y el redondeado; se puede seguir cambiando el monto a mano antes de pagar.

## 4 dic · 3.8.6 (urgente, publicado al momento)
8. ✅ Inicio con iconos grandes para el equipo en vista fácil: Mi turno (Vender, Cocina, Checar, Mis tareas, Inventario, Registrar gasto) y Para mí (🎁 Mi regalo en dic, Comida del personal, Mi monedero, Pedir, Aprende, Mi perfil). Barra del equipo fácil: Inicio · Tareas · Nuevo pedido · Menú · Perfil (Monedero pasa a icono). Salir de la caja regresa a Inicio. Dueño y equipo en completa sin cambios.

## 4 dic · 3.8.7 (aprobado y publicado al momento)
9. ✅ Inventario por restaurante: en 🗂️ Ordenar inventario → pestaña "🏪 Por restaurante" (solo dueño con 2+ restaurantes). Vista previa y botón "Separar": cada insumo queda donde tiene captura (existencias, conteos, compras, salidas, capturas o recetas); en los dos si tiene en ambos; solo-almacén al restaurante que elijas; sin captura se borra (se puede desmarcar); los que ya tenían restaurante elegido no se tocan. Desde ahora lo nuevo queda donde se capturó y si el otro lo captura con el mismo nombre se agrega ahí. Servidor: archivo aparte "Almacen" (Almacen.gs).
10. ✅ Concurso: si alguien ya abrió su caja y toca otra → "Solo puedes elegir 1 regalo 😋". Si otra persona abrió esa caja un instante antes → aviso "ya la abrió…" y el tablero se actualiza solo.

## 4 dic · 3.8.16 (pendiente de tu visto bueno · para las 11 pm)
11. ⏳ Recetas en su propia pantalla: chip 🧾 en cada producto del Menú (✓ / Falta variante / Sin separar por variante / Sin receta) y botón "🧾 Recetas y quién las arma". Pestaña por variante con copia de la anterior (lo cambiado en amarillo), Ingredientes · Desechables (siempre) · Solo para llevar, costo y margen por variante; extras y opciones abajo. El formulario del producto ya no trae la receta: botón "Editar receta". Permisos: dueño y gerente todas; área Cocina lo que no es de barra; área Barra las categorías de barra; los demás solo consultan. Recuadro "Quién arma las recetas" por negocio (con "Sin área"). Icono 🧾 Recetas en el Inicio del equipo. Servidor: archivo aparte "Recetas" (Recetas.gs).

## 4 dic · 3.8.8 (urgente, publicado al momento)
12. ✅ Concurso: un solo concurso para los dos negocios (se juntan los que había, sin perder cajas abiertas), lista de regalos agrupada por negocio, el negocio aparece en cada caja abierta y el tablero se actualiza solo cada 10 s con animación. Servidor: Concurso.gs 2.0 (reemplaza al anterior).

## 4 dic · 3.8.10 (urgente, publicado al momento)
13. ✅ Concurso: el tablero cabe en la pantalla del teléfono (4 columnas sin salirse).

## Pendiente sin publicar (espera visto bueno)
14. ⏳ Concurso: si dos personas ya tenían la misma caja (de tableros distintos), se quedan las dos en ella (Concurso.gs local).

## 5 dic · 3.8.12 (aprobado y publicado al momento)
15. ✅ Inventario: "📦 Piezas + abierto" en la captura de existencia (burbuja) y "📦 + abierto" en Contar inventario, para insumos que vienen en envase con gramos o ml (pieza, barra, bolsa…): cerradas + lo abierto, la app suma y convierte. No cambia nada más.
(recetas pasa a 3.8.13)
16. ✅ Almacén: "🔄 Cambiar" al surtir (manda otro insumo en lugar del pedido; nota "pidieron… · va…"; al recibir entra lo que llegó). "Lo que dejó la noche": ⋯ por insumo con Quitar de hoy · No se usa aquí · Es repetido de… · Eliminar. Servidor: Almacen.gs 1.1 (reemplaza al anterior).

## 5 dic · 3.8.13 (publicado a petición, 12:57)
17. ✅ Almacén más rápido. A) pedir/surtir/recibir ya no releen la hoja de Pedidos de clientes (solo actualizan el aviso del almacén) — Almacen.gs 1.2. C) Respuesta inmediata: la ventana se cierra al tocar Mandar/Surtir/Recibido con "⏳ …" y confirma sola; si falla, aviso con "Intentar otra vez".
(recetas pasa a 3.8.14)

## 5 dic · 3.8.14 (publicado a petición)
18. ✅ Burbuja "!" única con todo lo pendiente (surtir, noche, inventario, regalo, adelantos, Aprende, agregar insumo) + 🚫 Insumos apagados con "Ya hay" (Almacen.gs 1.3: invApagados). Se quedan aparte: pedidos de la app, efectivo por entregar y reloj.
19. ✅ sw.js: con copia guardada espera la página nueva máx. 2.5 s contando la descarga completa (con página lenta simulada: 69 s → 2.6 s).
(recetas pasa a 3.8.15)
Pendiente aparte: dominio — se agregaron 4 AAAA en GoDaddy; falta revisar GitHub Pages (pidele.app manda a www) y el AAB de Play apunta a www.

## 5 dic · 3.8.15 (publicado a petición)
20. ✅ WhatsApp de Pídele ya funciona (webhook, publicación de la app, WA_PHONE_ID real). Menú de ayuda (WhatsApp.gs 1.0): 1 factura · 2 contraseña (solo desde la app; al llegar el código: "en 10 s se abre la opción de nueva contraseña") · 3 monedero · 4 pedido en curso · 5 persona (número en la propiedad WA_SOPORTE_HUMANO; nunca en el código). Link ?v=misfacturas.
(recetas pasa a 3.8.16)
