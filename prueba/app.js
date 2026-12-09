/* ============================================================
   Prueba HTML - lógica de la página
   - cef.emit(evento, ...args)  -> envía al servidor (Pawn)
   - cef.on(evento, callback)   -> recibe del servidor (Pawn)
   El objeto global `cef` solo existe dentro del juego (samp-cef).
   ============================================================ */
(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const enJuego = typeof window.cef !== 'undefined';

    let pingPendiente = false;
    let timeoutPing = null;

    function marcar(idCheck, estado, texto) {
        const el = $(idCheck);
        el.classList.remove('ok', 'bad');
        if (estado) el.classList.add(estado);
        el.querySelector('small').textContent = texto;
    }

    function animarValor(id, valor) {
        const el = $(id);
        el.textContent = valor;           // textContent: nunca se interpreta como HTML
        el.classList.remove('pop');
        void el.offsetWidth;              // reinicia la animación
        el.classList.add('pop');
    }

    let timerToast = null;
    function toast(texto) {
        const t = $('toast');
        t.textContent = texto;
        t.classList.add('show');
        clearTimeout(timerToast);
        timerToast = setTimeout(() => t.classList.remove('show'), 2200);
    }

    // ---------------- Comprobación del navegador ----------------
    if (!enJuego) {
        // Abierto en un navegador normal (Chrome, etc.): solo vista previa.
        marcar('chk-cef', 'bad', 'Fuera del juego: modo vista previa');
        $('btn-ping').disabled = true;
        return;
    }
    marcar('chk-cef', 'ok', 'samp-cef activo');

    // ---------------- Servidor -> Página ----------------
    cef.on('prueba:bienvenida', (nombre, id) => {
        animarValor('val-nombre', String(nombre));
        animarValor('val-id', String(id));
        marcar('chk-srv', 'ok', 'La GM envió tus datos');
    });

    cef.on('prueba:pong', (contador, latencia) => {
        pingPendiente = false;
        clearTimeout(timeoutPing);
        $('btn-ping').disabled = false;

        animarValor('val-pings', String(contador));
        animarValor('val-lat', latencia + ' ms');
        marcar('chk-ping', 'ok', 'Pawn recibió y respondió el ping #' + contador);
    });

    cef.on('prueba:error', (mensaje) => {
        pingPendiente = false;
        clearTimeout(timeoutPing);
        $('btn-ping').disabled = false;
        toast(String(mensaje));
    });

    // ---------------- Página -> Servidor ----------------
    $('btn-ping').addEventListener('click', () => {
        if (pingPendiente) return;
        pingPendiente = true;
        $('btn-ping').disabled = true;

        // Una sola palabra: Pawn recibe los argumentos separados por espacios.
        cef.emit('prueba:ping', 'hola');

        // Si el servidor no responde en 5 s, se avisa.
        timeoutPing = setTimeout(() => {
            pingPendiente = false;
            $('btn-ping').disabled = false;
            marcar('chk-ping', 'bad', 'Sin respuesta del servidor (revisa el puerto UDP)');
        }, 5000);
    });

    $('btn-cerrar').addEventListener('click', () => {
        $('panel').classList.add('saliendo');
        setTimeout(() => {
            cef.set_focus(false);         // devuelve el ratón/teclado al juego
            cef.emit('prueba:cerrar');    // el servidor oculta el navegador
        }, 300);
    });
})();
