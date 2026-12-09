/* ============================================================
   items.js — Nombre, descripción e icono de cada objeto.

   Los IDs deben coincidir con servidor: modules/items/items.pwn
   El icono es assets/items/<id>.png (PNG 128x128 con transparencia).
   ============================================================ */
window.ITEMS = {
    1: { name: 'Hamburguesa',       desc: 'Comida rápida recién hecha. Quita 35 de hambre.' },
    2: { name: 'Refresco',          desc: 'Lata fría de refresco. Quita 35 de sed.' },
    3: { name: 'Botiquín',          desc: 'Material de primeros auxilios. Restaura toda la vida.' },
    4: { name: 'Chaleco antibalas', desc: 'Protección balística. Llena el chaleco al 100%.' },
    5: { name: 'Teléfono',          desc: 'Tu smartphone. Disponible en la próxima actualización.' },
    6: { name: 'Cerveza',           desc: 'Quita 15 de sed, pero te emborracha.' },
    7: { name: 'Maletín',           desc: 'Un maletín cerrado. No se puede usar.' },
};

window.itemIcon = (id) => 'assets/items/' + id + '.png?v=' + (window.VW_VERSION || '1');
window.itemName = (id) => (ITEMS[id] ? ITEMS[id].name : 'Objeto #' + id);
