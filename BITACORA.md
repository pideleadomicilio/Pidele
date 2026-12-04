# Bitácora de cambios pendientes de publicar


**Regla:** cada cambio se le muestra a Pavel con imágenes y solo se publica lo que él aprueba. Estado: ⏳ esperando aprobación · ✅ aprobado.
Publicación diaria: 11:00 pm (America/Mazatlan). Urgentes: al momento.

## Para la publicación del 4 dic 2026 (web 3.8.1, sobre la 3.8.0 que se subió a main · servidor sin cambios)
1. ⏳ **Pedidos y Cobrar del panel del dueño abren la caja completa** (Pedidos → Mesas y pedidos; Cobrar → Vender).
   - Mueve: el dueño ya no ve la caja en modo mesero ni "Mis ventas" (queda "Mi turno"). Gerentes, cajeros y meseros sin cambio.
2. ⏳ **El efectivo que cobra el dueño queda "por entregar a caja"**, como el de un mesero.
   - Mueve: ya no entra directo al cajón; sale en "Efectivo por entregar" y en el corte como "sin entregar" si no se registró la entrega. Desde la tableta de caja (cuenta de equipo) o si el dueño abrió la caja, entra directo como antes.
3. ⏳ **🎁 Regalos de fin de año** (nuevo, web 3.8.3: cajas con moño, nieve, revelación con rayos y confeti en toda la pantalla + archivo de servidor aparte `Concurso.gs`).
   - El dueño, en Más → Tu equipo y tu dinero → 🎁 Regalos de fin de año, asigna un regalo a cada persona, escribe el mensaje y la hora de apertura, y manda las invitaciones.
   - Cada quien ve la burbuja "🎁 ¡Tienes un regalo!", abre el tablero de 16 cajas, elige una y le sale su regalo; la caja queda con su nombre y premio. Solo una caja por persona. Al dueño le llega aviso de cada caja abierta.
   - Mueve: nada. Se agrega un botón en el Más del dueño y la burbuja solo aparece a quien tiene regalo sin abrir.
   - Servidor: archivo nuevo `Concurso.gs` (se agrega junto a Code.gs, no lo reemplaza).
