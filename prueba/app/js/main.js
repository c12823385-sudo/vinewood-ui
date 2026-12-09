/* ============================================================
   main.js — Teclas globales de la interfaz.

   El servidor activa cef_always_listen_keys: la página recibe las
   teclas aunque el jugador esté jugando (sin ratón en el panel).
   ============================================================ */
(function () {
    'use strict';

    let lastToggle = 0;

    document.addEventListener('keydown', (e) => {
        if (e.repeat) return;

        // Mientras escribe en un campo de la interfaz, no se cuentan atajos.
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (e.code === 'KeyI') {
            const now = Date.now();
            if (now - lastToggle < 300) return;   // evita dobles pulsaciones
            lastToggle = now;

            if (Inventory.isOpen()) Inventory.requestClose();
            else Bridge.emit('inv:alternar');
            return;
        }

        if (e.code === 'Escape' && Inventory.isOpen()) {
            Inventory.requestClose();
            return;
        }

        // Con el inventario abierto: teclas 1-6 usan esas casillas.
        if (Inventory.isOpen() && /^Digit[1-6]$/.test(e.code)) {
            Inventory.useSlot(Number(e.code.slice(5)) - 1);
        }
    });

    // Vista previa en un navegador normal: abre el inventario de ejemplo.
    if (!Bridge.inGame) {
        document.documentElement.style.background = 'linear-gradient(160deg, #3a4a5e, #1c2230 60%, #2d2418)';
        setTimeout(() => Bridge.emit('inv:alternar'), 300);
    }
})();
