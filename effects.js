/* =============================================
   RADAR PNSA — EFEITOS VISUAIS
   Visual-only: does not call or change any app function.
   - 3D tilt with light glare on cards across the screens (see TILT_SELECTOR)
   - Numbers count up to their new value when the app updates them
   Both turn off on touch screens and with "reduce motion" enabled.
   ============================================= */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    /* ---------- 1. 3D tilt following the mouse ---------- */
    var TILT_SELECTOR = [
        '.metric-card', '.welcome-banner',           // Minha Área
        '.agenda-stat',                              // Minha Agenda
        '.quadro-stat-item',                         // Quadro Geral
        '.analytics-metric',                         // Analytics
        '.workload-card',                            // Carga de Trabalho
        '.template-card',                            // Templates
        '.mural-card',                               // Mural
        '#patGrid > div'                             // Patrimônio
    ].join(', ');
    // Bigger cards tilt less
    var GENTLE = '.welcome-banner';
    var MEDIUM = '.workload-card, .template-card, .mural-card, #patGrid > div';
    var current = null;
    var lastEvent = null;
    var frame = 0;

    function maxTilt(el) {
        if (el.matches(GENTLE)) return 1.2;
        if (el.matches(MEDIUM)) return 2.5;
        return 3.5;
    }

    function clearTilt(el) {
        el.classList.remove('fx-tilting');
        el.style.removeProperty('--fx-rx');
        el.style.removeProperty('--fx-ry');
        el.style.removeProperty('--fx-mx');
        el.style.removeProperty('--fx-my');
    }

    function paintTilt() {
        frame = 0;
        if (!current || !lastEvent) return;
        var r = current.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = Math.min(1, Math.max(0, (lastEvent.clientX - r.left) / r.width));
        var py = Math.min(1, Math.max(0, (lastEvent.clientY - r.top) / r.height));
        var m = maxTilt(current);
        current.style.setProperty('--fx-rx', ((0.5 - py) * m).toFixed(2) + 'deg');
        current.style.setProperty('--fx-ry', ((px - 0.5) * m).toFixed(2) + 'deg');
        current.style.setProperty('--fx-mx', (px * 100).toFixed(1) + '%');
        current.style.setProperty('--fx-my', (py * 100).toFixed(1) + '%');
    }

    document.addEventListener('pointermove', function (e) {
        if (reduceMotion.matches || !finePointer.matches || e.pointerType !== 'mouse') {
            if (current) { clearTilt(current); current = null; }
            return;
        }
        var target = e.target && e.target.closest ? e.target.closest(TILT_SELECTOR) : null;
        if (target !== current) {
            if (current) clearTilt(current);
            current = target;
            if (current) current.classList.add('fx-tilting');
        }
        if (!current) return;
        lastEvent = e;
        if (!frame) frame = requestAnimationFrame(paintTilt);
    }, { passive: true });

    // Mouse left the window
    document.addEventListener('mouseout', function (e) {
        if (!e.relatedTarget && current) { clearTilt(current); current = null; }
    });

    /* ---------- 2. Count-up numbers ---------- */
    var COUNT_IDS = ['mTotal', 'mPending', 'mReview', 'mDone', 'agendaTotal', 'agendaPending', 'agendaDone'];

    function setupCounter(el) {
        var shown = parseInt(el.textContent, 10) || 0;
        var anim = 0;
        var observer;

        // Write without re-triggering our own observer
        function write(value) {
            el.textContent = String(value);
            observer.takeRecords();
        }

        observer = new MutationObserver(function () {
            var text = el.textContent.trim();
            if (!/^\d+$/.test(text)) { shown = 0; return; }
            var target = parseInt(text, 10);
            if (anim) { cancelAnimationFrame(anim); anim = 0; }
            var from = shown;
            shown = target;
            // No animation: same value, reduce motion, or screen not visible
            if (from === target || reduceMotion.matches || el.offsetParent === null) return;

            var start = performance.now();
            var duration = Math.min(900, 350 + Math.abs(target - from) * 20);
            write(from);
            function step(now) {
                var p = Math.min(1, (now - start) / duration);
                var eased = 1 - Math.pow(1 - p, 3);
                write(Math.round(from + (target - from) * eased));
                anim = p < 1 ? requestAnimationFrame(step) : 0;
            }
            anim = requestAnimationFrame(step);
        });
        observer.observe(el, { childList: true, characterData: true, subtree: true });
    }

    function init() {
        COUNT_IDS.forEach(function (id) {
            var el = document.getElementById(id);
            if (el) setupCounter(el);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

/* ---------------------------------------------------------------------------
   Sidebar counters: hide the badge while its count is 0 (visual only; the
   number keeps being written by the system exactly as before).
   --------------------------------------------------------------------------- */
(function () {
    'use strict';

    var BADGE_IDS = ['badgeRequests', 'badgeReview', 'badgeTasks'];

    function sync(el) {
        el.classList.toggle('fx-zero', el.textContent.trim() === '0');
    }

    function init() {
        BADGE_IDS.forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            sync(el);
            new MutationObserver(function () { sync(el); })
                .observe(el, { childList: true, characterData: true, subtree: true });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
