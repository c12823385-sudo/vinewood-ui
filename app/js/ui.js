/* ============================================================
   ui.js — Notificaciones (toasts) comunes a toda la interfaz.

   El servidor envía: ui:aviso(tipo, codigo, idObjeto, cantidad, extra)
   y aquí se convierte en un texto en español.
   ============================================================ */
(function () {
    'use strict';

    const MESSAGES = {
        // Éxito / información
        usado:             (d) => `Usaste ${d.item}.`,
        tirado:            (d) => `Tiraste ${d.n}x ${d.item} al suelo.`,
        entregado:         (d) => `Le diste ${d.n}x ${d.item} a ${d.extra}.`,
        recibido:          (d) => `${d.extra} te dio ${d.n}x ${d.item}.`,
        recogido:          (d) => `Recogiste ${d.n}x ${d.item}.`,
        // Errores
        vida_llena:        ()  => 'Ya tienes la vida al máximo.',
        chaleco_lleno:     ()  => 'Ya tienes el chaleco completo.',
        telefono_pronto:   ()  => 'El teléfono llegará en la próxima actualización.',
        no_usable:         (d) => `${d.item} no se puede usar.`,
        cantidad_invalida: ()  => 'Cantidad no válida.',
        solo_a_pie:        ()  => 'Solo puedes tirar objetos a pie.',
        suelo_lleno:       ()  => 'Hay demasiados objetos en el suelo.',
        jugador_invalido:  ()  => 'Ese jugador no está disponible.',
        jugador_lejos:     ()  => 'El jugador está demasiado lejos.',
        destino_lleno:     (d) => `${d.extra} no tiene espacio en el inventario.`,
        inventario_lleno:  ()  => 'Tu inventario está lleno.',
        // Estado del personaje
        sin_hambre:        ()  => 'No tienes hambre ahora.',
        sin_sed:           ()  => 'No tienes sed ahora.',
        hambre_baja:       ()  => 'Tienes hambre. Come algo pronto.',
        sed_baja:          ()  => 'Tienes sed. Bebe algo pronto.',
        hambre:            ()  => 'Te estás muriendo de hambre.',
        sed:               ()  => 'Te estás muriendo de sed.',
        nivel:             (d) => `¡Subiste a nivel ${d.n}!`,
    };

    const box = document.getElementById('toasts');
    const MAX_TOASTS = 4;

    function toast(type, text, itemId) {
        const el = document.createElement('div');
        el.className = 'toast toast--' + type;

        if (itemId > 0) {
            const img = document.createElement('img');
            img.src = itemIcon(itemId);
            img.alt = '';
            el.appendChild(img);
        }
        const span = document.createElement('span');
        span.textContent = text;          // textContent: nunca se interpreta como HTML
        el.appendChild(span);

        box.appendChild(el);
        while (box.children.length > MAX_TOASTS) box.firstChild.remove();

        setTimeout(() => {
            el.classList.add('is-leaving');
            setTimeout(() => el.remove(), 200);
        }, 3200);
    }

    Bridge.on('ui:aviso', (type, code, itemId, amount, extra) => {
        const build = MESSAGES[code];
        if (!build) return;
        const id = Number(itemId) || 0;
        const text = build({
            item: id ? itemName(id) : '',
            n: Number(amount) || 0,
            extra: String(extra || '').replace(/_/g, ' '),
        });
        toast(type, text, code === 'cantidad_invalida' ? 0 : id);
    });

    window.UI = { toast };
})();
