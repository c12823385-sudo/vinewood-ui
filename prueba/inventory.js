/* ============================================================
   inventory.js — Panel de inventario

   La página NUNCA cambia el inventario por su cuenta: pide la acción
   al servidor (inv:mover, inv:usar...) y redibuja con lo que este
   responde (inv:datos). Así nadie puede hacer trampas desde la web.
   ============================================================ */
(function () {
    'use strict';

    const SLOTS = 24;
    const $ = (id) => document.getElementById(id);

    const el = {
        win:     $('inventory'),
        grid:    $('inv-grid'),
        cap:     $('inv-capacity'),
        close:   $('inv-close'),
        empty:   $('inv-empty'),
        content: $('inv-content'),
        icon:    $('inv-d-icon'),
        name:    $('inv-d-name'),
        amount:  $('inv-d-amount'),
        desc:    $('inv-d-desc'),
        qty:     $('inv-qty'),
        minus:   $('inv-qty-minus'),
        plus:    $('inv-qty-plus'),
        use:     $('inv-use'),
        drop:    $('inv-drop'),
        target:  $('inv-target'),
        give:    $('inv-give'),
        ghost:   $('drag-ghost'),
    };

    const state = {
        open: false,
        slots: [],          // [{ item, amount }]
        selected: -1,
        qty: 1,
    };

    /* ---------- Construcción de las casillas (una sola vez) ---------- */
    const slotEls = [];
    for (let i = 0; i < SLOTS; i++) {
        const s = document.createElement('div');
        s.className = 'slot is-empty';
        s.dataset.index = i;
        s.innerHTML = '<span class="slot__key"></span><img alt="" hidden><span class="slot__qty"></span>';
        s.children[0].textContent = i + 1;
        el.grid.appendChild(s);
        slotEls.push(s);
    }

    /* ---------- Datos del servidor ---------- */
    // "item,cantidad;item,cantidad;..."
    function parseSlots(text) {
        const out = [];
        const parts = String(text || '').split(';');
        for (let i = 0; i < SLOTS; i++) {
            const [item, amount] = (parts[i] || '0,0').split(',').map(Number);
            out.push({ item: item || 0, amount: amount || 0 });
        }
        return out;
    }

    // "id|nombre;id|nombre;..."
    function parseNearby(text) {
        return String(text || '')
            .split(';')
            .filter(Boolean)
            .map((p) => {
                const [id, name] = p.split('|');
                return { id: Number(id), name: (name || '').replace(/_/g, ' ') };
            });
    }

    /* ---------- Dibujo ---------- */
    function renderSlots() {
        let used = 0;
        state.slots.forEach((s, i) => {
            const node = slotEls[i];
            const img = node.children[1];
            const qty = node.children[2];

            if (s.item) {
                used++;
                if (img.dataset.item !== String(s.item)) {
                    img.src = itemIcon(s.item);
                    img.dataset.item = s.item;
                }
                img.hidden = false;
                qty.textContent = s.amount > 1 ? 'x' + s.amount : '';
                node.classList.remove('is-empty');
                node.title = itemName(s.item);
            } else {
                img.hidden = true;
                img.dataset.item = '';
                qty.textContent = '';
                node.classList.add('is-empty');
                node.title = '';
            }
            node.classList.toggle('is-selected', i === state.selected);
        });
        el.cap.textContent = used + ' / ' + SLOTS;
    }

    function renderDetail() {
        const s = state.slots[state.selected];
        if (!s || !s.item) {
            state.selected = -1;
            el.empty.hidden = false;
            el.content.hidden = true;
            return;
        }
        const info = ITEMS[s.item] || {};
        el.empty.hidden = true;
        el.content.hidden = false;
        el.icon.src = itemIcon(s.item);
        el.name.textContent = itemName(s.item);
        el.amount.textContent = 'Cantidad: ' + s.amount;
        el.desc.textContent = info.desc || '';

        state.qty = Math.min(Math.max(1, state.qty), s.amount);
        el.qty.textContent = state.qty;
        el.minus.disabled = state.qty <= 1;
        el.plus.disabled = state.qty >= s.amount;
        el.give.disabled = el.target.options.length === 0 || !el.target.value;
    }

    function renderNearby(list) {
        const previous = el.target.value;
        el.target.textContent = '';

        if (list.length === 0) {
            const o = document.createElement('option');
            o.value = '';
            o.textContent = 'Nadie cerca';
            el.target.appendChild(o);
            el.target.disabled = true;
        } else {
            list.forEach((p) => {
                const o = document.createElement('option');
                o.value = p.id;
                o.textContent = p.name + ' (' + p.id + ')';
                el.target.appendChild(o);
            });
            el.target.disabled = false;
            if (list.some((p) => String(p.id) === previous)) el.target.value = previous;
        }
    }

    function applyData(slotsText, nearbyText) {
        state.slots = parseSlots(slotsText);
        renderNearby(parseNearby(nearbyText));
        renderSlots();
        renderDetail();
    }

    /* ---------- Abrir / cerrar ---------- */
    let closeTimer = null;

    function show() {
        clearTimeout(closeTimer);
        state.open = true;
        el.win.hidden = false;
        el.win.classList.remove('is-closing');
        // Reinicia la animación de entrada
        el.win.classList.remove('is-open');
        void el.win.offsetWidth;
        el.win.classList.add('is-open');
    }

    function hide() {
        if (!state.open) return;
        state.open = false;
        cancelDrag();
        el.win.classList.remove('is-open');
        el.win.classList.add('is-closing');
        closeTimer = setTimeout(() => {
            el.win.hidden = true;
            el.win.classList.remove('is-closing');
        }, 140);
    }

    // Cerrar desde la página: se suelta el ratón al instante (sin esperar
    // al servidor) para que el jugador recupere el control sin retardo.
    function requestClose() {
        Bridge.focus(false);
        hide();
        Bridge.emit('inv:cerrar');
    }

    Bridge.on('inv:abrir', (slots, nearby) => { applyData(slots, nearby); show(); });
    Bridge.on('inv:datos', (slots, nearby) => applyData(slots, nearby));
    Bridge.on('inv:cerrar', () => hide());

    /* ---------- Selección y acciones ---------- */
    function select(index) {
        const s = state.slots[index];
        if (!s || !s.item) return;
        if (state.selected !== index) state.qty = 1;
        state.selected = index;
        renderSlots();
        renderDetail();
    }

    function useSelected() {
        if (state.selected >= 0) Bridge.emit('inv:usar', state.selected);
    }

    el.use.addEventListener('click', useSelected);

    el.drop.addEventListener('click', () => {
        if (state.selected >= 0) Bridge.emit('inv:tirar', state.selected, state.qty);
    });

    el.give.addEventListener('click', () => {
        if (state.selected < 0 || !el.target.value) return;
        Bridge.emit('inv:dar', state.selected, state.qty, Number(el.target.value));
    });

    el.target.addEventListener('change', renderDetail);
    el.minus.addEventListener('click', () => { state.qty--; renderDetail(); });
    el.plus.addEventListener('click', () => { state.qty++; renderDetail(); });
    el.close.addEventListener('click', requestClose);

    /* ---------- Arrastrar y soltar (con ratón, compatible con CEF) ---------- */
    const drag = { from: -1, active: false, startX: 0, startY: 0, over: -1 };
    const DRAG_THRESHOLD = 5;   // píxeles antes de empezar a arrastrar

    function slotAt(x, y) {
        const node = document.elementFromPoint(x, y);
        const slot = node && node.closest ? node.closest('.slot') : null;
        return slot ? Number(slot.dataset.index) : -1;
    }

    function moveGhost(x, y) {
        el.ghost.style.transform = 'translate(' + (x - 34) + 'px,' + (y - 34) + 'px)';
    }

    function setOver(index) {
        if (drag.over === index) return;
        if (drag.over >= 0) slotEls[drag.over].classList.remove('is-target');
        drag.over = index;
        if (index >= 0 && index !== drag.from) slotEls[index].classList.add('is-target');
    }

    function cancelDrag() {
        if (drag.from >= 0) slotEls[drag.from].classList.remove('is-dragging');
        setOver(-1);
        el.ghost.hidden = true;
        drag.from = -1;
        drag.active = false;
    }

    el.grid.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        const index = slotAt(e.clientX, e.clientY);
        if (index < 0 || !state.slots[index] || !state.slots[index].item) return;
        e.preventDefault();
        select(index);
        drag.from = index;
        drag.startX = e.clientX;
        drag.startY = e.clientY;
    });

    document.addEventListener('mousemove', (e) => {
        if (drag.from < 0) return;

        if (!drag.active) {
            if (Math.abs(e.clientX - drag.startX) + Math.abs(e.clientY - drag.startY) < DRAG_THRESHOLD) return;
            drag.active = true;
            el.ghost.firstElementChild.src = itemIcon(state.slots[drag.from].item);
            el.ghost.hidden = false;
            slotEls[drag.from].classList.add('is-dragging');
        }
        moveGhost(e.clientX, e.clientY);
        setOver(slotAt(e.clientX, e.clientY));
    });

    document.addEventListener('mouseup', (e) => {
        if (drag.from < 0) return;
        const from = drag.from;
        const wasDragging = drag.active;
        const to = slotAt(e.clientX, e.clientY);
        cancelDrag();

        if (wasDragging && to >= 0 && to !== from) {
            state.selected = to;
            Bridge.emit('inv:mover', from, to);
        }
    });

    el.grid.addEventListener('dblclick', (e) => {
        const index = slotAt(e.clientX, e.clientY);
        if (index >= 0 && state.slots[index] && state.slots[index].item) {
            select(index);
            useSelected();
        }
    });

    window.Inventory = {
        isOpen: () => state.open,
        requestClose,
        useSlot(index) {
            if (state.slots[index] && state.slots[index].item) {
                select(index);
                useSelected();
            }
        },
    };
})();
