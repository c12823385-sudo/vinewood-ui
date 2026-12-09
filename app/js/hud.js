/* ============================================================
   hud.js — HUD del personaje.

   El servidor envía (solo cuando algo cambia):
   hud:datos(vida, chaleco, dinero, banco, hambre, sed, nivel, xp, xpNecesaria, id, jugadores)
   ============================================================ */
(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const hud = $('hud');
    const LOW = 20;   // por debajo de este valor el indicador parpadea

    const fmt = new Intl.NumberFormat('es-CO');
    const money = (n) => (n < 0 ? '-$' : '$') + fmt.format(Math.abs(n));

    const last = {};

    function setText(id, text) {
        const el = $(id);
        if (el.textContent !== text) el.textContent = text;
    }

    function setMoney(id, value) {
        const el = $(id);
        if (last[id] !== undefined && last[id] !== value) {
            el.classList.remove('up', 'down');
            void el.offsetWidth;                       // reinicia la animación
            el.classList.add(value > last[id] ? 'up' : 'down');
        }
        last[id] = value;
        setText(id, money(value));
    }

    function setRing(id, value, lowAlert) {
        const v = Math.max(0, Math.min(100, value));
        const box = $('hud-' + id);
        box.querySelector('.ring__fill').style.strokeDashoffset = String(100 - v);
        box.querySelector('.stat__value').textContent = v;
        box.classList.toggle('is-low', lowAlert && v <= LOW);
    }

    Bridge.on('hud:datos', (hp, ar, cash, bank, hunger, thirst, level, xp, xpNeed, id, players) => {
        setRing('health', Number(hp), true);
        setRing('armour', Number(ar), false);
        setRing('hunger', Number(hunger), true);
        setRing('thirst', Number(thirst), true);

        setMoney('hud-money', Number(cash));
        setMoney('hud-bank', Number(bank));

        setText('hud-level', String(level));
        setText('hud-xp', String(xp));
        setText('hud-xpneed', String(xpNeed));
        $('hud-xpbar').style.width = Math.min(100, (Number(xp) / Math.max(1, Number(xpNeed))) * 100) + '%';

        setText('hud-id', String(id));
        setText('hud-players', String(players));

        hud.classList.add('is-ready');
    });
})();
