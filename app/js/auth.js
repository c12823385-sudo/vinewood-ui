/* ============================================================
   auth.js — Login y registro.

   Servidor -> página:
     auth:mostrar(modo, nombre)    modo = "login" | "registro"
     auth:error(codigo, restantes)
     auth:ok()
   Página -> servidor:
     auth:enviar(claveHex)   la contraseña en hexadecimal, para que
                             los espacios no rompan los argumentos.
   La contraseña real solo la ve el servidor, que la cifra con bcrypt.
   ============================================================ */
(function () {
    'use strict';

    const MIN = 6, MAX = 32, MAX_ATTEMPTS = 3;

    const $ = (id) => document.getElementById(id);
    const el = {
        root: $('auth'), card: $('auth-card'),
        eyebrow: $('auth-eyebrow'), title: $('auth-title'), lead: $('auth-lead'), name: $('auth-name'),
        form: $('auth-form'), pass: $('auth-pass'), confirm: $('auth-confirm'),
        fPass: $('auth-f-pass'), fConfirm: $('auth-f-confirm'), strength: $('auth-strength'),
        eye: $('auth-eye'), error: $('auth-error'), submit: $('auth-submit'), submitText: $('auth-submit-text'),
        welcome: $('auth-welcome'), welcomeText: $('auth-welcome-text'), attempts: $('auth-attempts'),
    };

    const ERRORS = {
        clave_incorrecta:    (n) => `Contraseña incorrecta. Te quedan ${n} ${n === 1 ? 'intento' : 'intentos'}.`,
        clave_invalida:      () => `La contraseña debe tener entre ${MIN} y ${MAX} caracteres.`,
        demasiados_intentos: () => 'Demasiados intentos fallidos. Serás desconectado.',
        tiempo_agotado:      () => 'Se agotó el tiempo para iniciar sesión.',
        sin_base_datos:      () => 'El servidor no está disponible. Inténtalo más tarde.',
        error_servidor:      () => 'Ocurrió un error. Inténtalo de nuevo.',
    };

    let mode = 'login';
    let playerName = '';
    let busy = false;

    function isOpen() { return !el.root.hidden; }

    function setBusy(state) {
        busy = state;
        el.submit.disabled = state;
        el.submit.classList.toggle('is-loading', state);
    }

    function showError(text) {
        el.error.textContent = text || '';
        if (!text) return;
        el.card.classList.remove('is-shake');
        void el.card.offsetWidth;            // reinicia la animación
        el.card.classList.add('is-shake');
    }

    function setAttempts(left) {
        [...el.attempts.children].forEach((dot, i) => dot.classList.toggle('is-used', i >= left));
    }

    // Nivel de seguridad 0-4 (solo informativo).
    function strengthOf(p) {
        if (!p) return 0;
        let s = p.length >= MIN ? 1 : 0;
        if (p.length >= 10) s++;
        if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
        if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
        return Math.max(1, s);
    }

    // Texto -> hexadecimal (solo caracteres normales, ASCII 32-126).
    function toHex(text) {
        let out = '';
        for (let i = 0; i < text.length; i++) out += text.charCodeAt(i).toString(16).padStart(2, '0');
        return out;
    }
    const validChars = (p) => /^[\x20-\x7E]*$/.test(p);

    function show(newMode, name) {
        mode = newMode === 'registro' ? 'registro' : 'login';
        playerName = String(name || '').replace(/_/g, ' ');
        const register = mode === 'registro';

        el.eyebrow.textContent = register ? 'Nuevo en la ciudad' : 'Bienvenido de nuevo';
        el.title.textContent = register ? 'Crear cuenta' : 'Iniciar sesión';
        el.lead.textContent = register
            ? 'Este personaje no tiene cuenta. Elige una contraseña para registrarlo.'
            : 'Escribe tu contraseña para entrar a la ciudad.';
        el.submitText.textContent = register ? 'Crear cuenta y jugar' : 'Entrar';
        el.name.textContent = playerName || '—';

        el.fConfirm.hidden = !register;
        el.strength.hidden = !register;
        el.attempts.hidden = register;
        el.pass.placeholder = register ? `Mínimo ${MIN} caracteres` : 'Tu contraseña';

        el.pass.value = el.confirm.value = '';
        el.strength.dataset.level = 0;
        el.form.hidden = false;
        el.welcome.hidden = true;
        setAttempts(MAX_ATTEMPTS);
        showError('');
        setBusy(false);

        el.root.classList.remove('is-leaving');
        el.root.hidden = false;
        setTimeout(() => el.pass.focus(), 80);
    }

    function submit(e) {
        e.preventDefault();
        if (busy) return;

        const pass = el.pass.value;
        el.fPass.classList.remove('is-bad');
        el.fConfirm.classList.remove('is-bad');

        if (pass.length < MIN || pass.length > MAX) {
            el.fPass.classList.add('is-bad');
            return showError(ERRORS.clave_invalida());
        }
        if (!validChars(pass)) {
            el.fPass.classList.add('is-bad');
            return showError('Usa solo letras sin tilde, números y símbolos normales.');
        }
        if (mode === 'registro' && pass !== el.confirm.value) {
            el.fConfirm.classList.add('is-bad');
            return showError('Las contraseñas no coinciden.');
        }

        showError('');
        setBusy(true);
        Bridge.emit('auth:enviar', toHex(pass));
    }

    el.card.addEventListener('submit', submit);

    el.pass.addEventListener('input', () => {
        el.fPass.classList.remove('is-bad');
        if (mode === 'registro') el.strength.dataset.level = strengthOf(el.pass.value);
    });
    el.confirm.addEventListener('input', () => el.fConfirm.classList.remove('is-bad'));

    el.eye.addEventListener('click', () => {
        const visible = el.pass.type === 'text';
        el.pass.type = el.confirm.type = visible ? 'password' : 'text';
        el.pass.focus();
    });

    Bridge.on('auth:mostrar', show);

    Bridge.on('auth:error', (code, left) => {
        setBusy(false);
        const n = Number(left) || 0;
        const build = ERRORS[code] || ERRORS.error_servidor;
        showError(build(n));
        if (code === 'clave_incorrecta') {
            setAttempts(n);
            el.pass.value = '';
            el.fPass.classList.add('is-bad');
            el.pass.focus();
        }
        if (code === 'demasiados_intentos') setAttempts(0);
        if (code === 'demasiados_intentos' || code === 'tiempo_agotado' || code === 'sin_base_datos') {
            el.submit.disabled = true;
        }
    });

    Bridge.on('auth:ok', () => {
        setBusy(false);
        el.form.hidden = true;
        el.welcome.hidden = false;
        el.welcomeText.textContent = `¡Bienvenido, ${playerName.split(' ')[0] || 'a Vinewood'}!`;
        setTimeout(() => {
            el.root.classList.add('is-leaving');
            setTimeout(() => { el.root.hidden = true; el.root.classList.remove('is-leaving'); }, 350);
        }, 1100);
    });

    window.Auth = { isOpen };
})();
