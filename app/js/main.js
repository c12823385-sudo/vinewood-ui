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

        // Durante el login no funciona ningún atajo.
        if (window.Auth && Auth.isOpen()) return;

        // Mientras escribe en un campo de la interfaz, no se cuentan atajos.
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        // samp-cef envía el código de tecla de Windows (keyCode). Se
        // comprueban las tres formas para que funcione en cualquier caso.
        const isI = e.keyCode === 73 || e.code === 'KeyI' || (e.key && e.key.toLowerCase() === 'i');
        const isEsc = e.keyCode === 27 || e.code === 'Escape' || e.key === 'Escape';

        if (isI) {
            const now = Date.now();
            if (now - lastToggle < 300) return;   // evita dobles pulsaciones
            lastToggle = now;

            if (Inventory.isOpen()) Inventory.requestClose();
            else Bridge.emit('inv:alternar');
            return;
        }

        if (isEsc && Inventory.isOpen()) {
            Inventory.requestClose();
            return;
        }

        // Con el inventario abierto: teclas 1-6 usan esas casillas.
        if (Inventory.isOpen() && e.keyCode >= 49 && e.keyCode <= 54) {
            Inventory.useSlot(e.keyCode - 49);
        }
    });

    // Vista previa en un navegador normal: fondo de ejemplo.
    if (!Bridge.inGame) {
        document.documentElement.style.background = 'linear-gradient(160deg, #3a4a5e, #1c2230 60%, #2d2418)';
    }
})();
