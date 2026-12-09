/* ============================================================
   bridge.js — Comunicación con el servidor (samp-cef)

   Bridge.on(evento, fn)       recibe eventos de la GM (Pawn)
   Bridge.emit(evento, ...a)   envía eventos a la GM
   Bridge.focus(true/false)    da o quita el ratón/teclado a la interfaz

   Fuera del juego (Chrome normal) se activa un "servidor simulado"
   para poder ver y probar los paneles sin entrar a SA-MP.
   ============================================================ */
(function () {
    'use strict';

    const inGame = typeof window.cef !== 'undefined';
    const handlers = {};

    function dispatch(event, args) {
        (handlers[event] || []).forEach((fn) => fn(...args));
    }

    const Bridge = {
        inGame,

        on(event, fn) {
            (handlers[event] = handlers[event] || []).push(fn);
            if (inGame) cef.on(event, fn);
        },

        emit(event, ...args) {
            // Pawn recibe los argumentos separados por espacios:
            // solo se envían números o palabras sin espacios.
            if (inGame) cef.emit(event, ...args);
            else Mock.handle(event, args);
        },

        focus(state) {
            if (inGame) cef.set_focus(state);
        },
    };

    /* ---------- Servidor simulado (solo vista previa) ---------- */
    const Mock = {
        slots: [[1, 3], [2, 2], [3, 1], [4, 1], [5, 1], [6, 2]],
        open: false,
        attempts: 3,

        serialize() {
            const out = [];
            for (let i = 0; i < 24; i++) {
                const s = this.slots[i] || [0, 0];
                out.push(s[0] + ',' + s[1]);
            }
            return out.join(';') + ';';
        },

        send(event) {
            setTimeout(() => dispatch(event, [this.serialize(), '7|Carlos_Mendez;12|Laura_Rios;']), 40);
        },

        handle(event, args) {
            const n = args.map(Number);
            const s = this.slots;
            switch (event) {
                case 'auth:enviar': {
                    // Vista previa: la contraseña de prueba es 123456.
                    const pass = (args[0].match(/../g) || []).map((h) => String.fromCharCode(parseInt(h, 16))).join('');
                    setTimeout(() => {
                        if (location.search.includes('registro') || pass === '123456') {
                            dispatch('auth:ok', []);
                            setTimeout(() => dispatch('hud:datos', [76, 40, 1250, 5000, 64, 18, 3, 5, 24, 0, 12]), 1500);
                        } else if (--this.attempts > 0) {
                            dispatch('auth:error', ['clave_incorrecta', this.attempts]);
                        } else {
                            dispatch('auth:error', ['demasiados_intentos', 0]);
                        }
                    }, 600);
                    break;
                }
                case 'inv:alternar':
                    this.open = !this.open;
                    if (this.open) this.send('inv:abrir');
                    else dispatch('inv:cerrar', []);
                    break;
                case 'inv:cerrar':
                    this.open = false;
                    dispatch('inv:cerrar', []);
                    break;
                case 'inv:mover': {
                    const tmp = s[n[1]] || [0, 0];
                    s[n[1]] = s[n[0]] || [0, 0];
                    s[n[0]] = tmp;
                    this.send('inv:datos');
                    break;
                }
                case 'inv:usar':
                    if (s[n[0]] && s[n[0]][0]) {
                        const id = s[n[0]][0];
                        if (--s[n[0]][1] <= 0) s[n[0]] = [0, 0];
                        dispatch('ui:aviso', ['ok', 'usado', id, 1, '']);
                        this.send('inv:datos');
                    }
                    break;
                case 'inv:tirar':
                case 'inv:dar':
                    if (s[n[0]] && s[n[0]][0]) {
                        const id = s[n[0]][0];
                        s[n[0]][1] -= n[1];
                        if (s[n[0]][1] <= 0) s[n[0]] = [0, 0];
                        if (event === 'inv:tirar') dispatch('ui:aviso', ['info', 'tirado', id, n[1], '']);
                        else dispatch('ui:aviso', ['ok', 'entregado', id, n[1], 'Carlos_Mendez']);
                        this.send('inv:datos');
                    }
                    break;
            }
        },
    };

    // Vista previa: primero el login (añade ?registro a la URL para ver el registro).
    if (!inGame) {
        setTimeout(() => dispatch('auth:mostrar', [location.search.includes('registro') ? 'registro' : 'login', 'Carlos_Mendez']), 200);
    }

    window.Bridge = Bridge;
})();
