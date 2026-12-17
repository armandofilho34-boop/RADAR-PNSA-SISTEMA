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

/* ---------------------------------------------------------------------------
   Emojis -> drawn line icons (visual only).
   Each UI emoji is shown as an SVG icon; the original emoji stays in the DOM
   inside a hidden span, so textContent (read or restored by the system) keeps
   exactly the same text. Not touched: form fields, <option>, native dialogs,
   attributes, and text written by users (demand names, comments, notices...).
   To undo: remove this block (and the "ponto 6" CSS block in radar-pro.css).
   --------------------------------------------------------------------------- */
(function () {
    'use strict';

    var P = {
        zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
        save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
        bars: '<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/>',
        trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
        alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
        file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
        bulb: '<path d="M9 18h6M10 22h4M15.1 14c.2-1 .7-1.7 1.4-2.5A4.6 4.6 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.4 2.5"/>',
        phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
        checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
        palette: '<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.7 1.7-1.7h2c3 0 5.5-2.5 5.5-5.5C22 6 17.5 2 12 2z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="6.5" r="1"/><circle cx="15.5" cy="7" r="1"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
        mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
        upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
        image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
        lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
        moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        rocket: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="m12 15-3-3a22 22 0 0 1 2-4A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
        bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
        edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
        camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
        box: '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
        hand: '<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        megaphone: '<path d="m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
        trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
        user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
        refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
        shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
        video: '<path d="m23 7-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
        tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
        tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><path d="M7 7h.01"/>',
        printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
        ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0zM14.5 12.5l2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
        shrink: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
        sparkle: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z"/>',
        clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2"/>',
        pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
        clip: '<path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
        pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
        mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
        eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
        folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
        arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
        signal: '<path d="M5 12.6a11 11 0 0 1 14 0M1.4 9a16 16 0 0 1 21.2 0M8.5 16.1a6 6 0 0 1 7 0M12 20h.01"/>',
        flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
        monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
        menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
        wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
        message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
        building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
        church: '<path d="M12 2v5M10 4h4M6 22V12l6-5 6 5v10M2 22h20M10 22v-4a2 2 0 0 1 4 0v4"/>',
        cross: '<path d="M12 2v20M7 8h10"/>',
        call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
        globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
        ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2zM13 5v2M13 17v2M13 11v2"/>',
        bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4M8 16h.01M16 16h.01"/>',
        target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2-1.2.5-2 2-2 3.8M14 14.7V17c0 .6.5 1 1 1.2 1.2.5 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
        stop: '<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/>',
        archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
        recycle: '<path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.2 9.5M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2.1M14 16l-3 3 3 3M8.3 13.6 7.2 9.5 3.1 10.6M9.3 5.8l1.1-1.9a1.8 1.8 0 0 1 3.1 0l3.9 6.8M13.4 9.6l4.1 1.1 1.1-4.1"/>'
    };

    // emoji -> icon name (or "dot:<color>" for the colored status circles)
    var MAP = {
        '⚡': 'zap', '🔍': 'search', '➕': 'plus', '📋': 'clipboard', '💾': 'save', '⚙': 'settings',
        '📊': 'bars', '📈': 'trend', '⚠': 'alert', '🚨': 'alert', '🚧': 'alert', '📄': 'file', '📜': 'file', '📝': 'edit',
        '💡': 'bulb', '📱': 'phone', '📲': 'phone', '✅': 'checkCircle', '✓': 'check', '✔': 'check',
        '❌': 'xCircle', '✕': 'x', '✗': 'x', '🛑': 'stop', '🎨': 'palette', '📩': 'mail', '📨': 'mail', '📧': 'mail', '✉️': 'mail', '✉': 'mail', '📥': 'download', '📤': 'upload', '⬆': 'upload', '⬇': 'download',
        '🖼': 'image', '🔐': 'lock', '🔒': 'lock', '🔑': 'key', '🌙': 'moon', '☀': 'sun', '🚀': 'rocket', '❓': 'help',
        '🔔': 'bell', '✏': 'edit', '🔗': 'link', '📷': 'camera', '📸': 'camera', '📦': 'box', '👋': 'hand',
        '📅': 'calendar', '📆': 'calendar', '🗓': 'calendar', '📢': 'megaphone', '📣': 'megaphone', '🗑': 'trash', '🧹': 'trash',
        '👤': 'user', '👥': 'users', '🔁': 'refresh', '🔄': 'refresh', '♻': 'recycle', '🔀': 'shuffle',
        '🎥': 'video', '🎬': 'video', '📺': 'tv', '🏷': 'tag', '🖨': 'printer', '📐': 'ruler', '🗜': 'shrink',
        '🎉': 'sparkle', '✨': 'sparkle', '✦': 'sparkle', '🎯': 'target', '🏆': 'trophy',
        '⏱': 'clock', '🕘': 'clock', '⏳': 'hourglass', '⌛': 'hourglass', '⏸': 'pause',
        '📎': 'clip', '📍': 'pin', '📌': 'pin', '🖱': 'mouse', '👁': 'eye', '👀': 'eye',
        '📁': 'folder', '📂': 'folder', '🗂': 'archive', '➔': 'arrow', '📡': 'signal', '📶': 'signal', '🔥': 'flame',
        '💻': 'monitor', '🖥': 'monitor', '☰': 'menu', '🛠': 'wrench', '💬': 'message', '🏢': 'building',
        '🏛': 'building', '⛪': 'church', '✝': 'cross', '📞': 'call', '🌐': 'globe', '🌍': 'globe', '🎟': 'ticket', '🤖': 'bot',
        '🔴': 'dot:#e2445c', '🟠': 'dot:#fdab3d', '🟡': 'dot:#ffcb00', '🟢': 'dot:#00c875', '🔵': 'dot:#579bfc',
        '🟣': 'dot:#a25ddc', '⚪': 'dot:#c4c4c4', '⚫': 'dot:#6b6b6b'
    };

    // Icons that carry a meaning keep a color, the rest follow the text color
    var TONE = { checkCircle: 'ok', check: 'ok', xCircle: 'bad', stop: 'bad', alert: 'warn' };

    var keys = Object.keys(MAP).sort(function (a, b) { return b.length - a.length; });
    var RE = new RegExp('(' + keys.map(function (k) {
        return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('|') + ')️?', 'g');

    // Never touch: form controls, code, editable areas, and text that users wrote
    var SKIP = 'script, style, textarea, input, select, option, svg, [contenteditable], .fx-emo, .fx-keep-emoji, ' +
        '.kanban-card-title, .execution-title, .td-title, .task-name, .workload-task-name, .search-item-name, ' +
        '.review-card-title, .activity-title, .mural-title, .mural-text, .comment-text, .comment-list, ' +
        '.feedback-text, .lixeira-cell, .notif-text, .notif-toast-text, [class*="descri"], [class*="briefing"]';

    function build(emoji) {
        var base = emoji.replace(/️/g, '');
        var name = MAP[base];
        var frag = document.createDocumentFragment();
        var keep = document.createElement('span');
        keep.className = 'fx-emo';
        keep.hidden = true;
        keep.textContent = emoji;
        if (name.indexOf('dot:') === 0) {
            var dot = document.createElement('span');
            dot.className = 'fx-dot';
            dot.setAttribute('aria-hidden', 'true');
            dot.style.setProperty('--dot', name.slice(4));
            // Inline size/color so the dot also renders where the CSS is absent (print windows)
            dot.style.cssText += ';display:inline-block;width:.62em;height:.62em;border-radius:50%;background:' + name.slice(4);
            frag.appendChild(dot);
        } else {
            var wrap = document.createElement('span');
            wrap.innerHTML = '<svg class="fx-ico' + (TONE[name] ? ' fx-ico--' + TONE[name] : '') +
                '" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.9"' +
                ' stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-0.16em" aria-hidden="true" focusable="false">' + P[name] + '</svg>';
            frag.appendChild(wrap.firstChild);
        }
        frag.appendChild(keep);
        return frag;
    }

    function swapTextNode(node) {
        var text = node.nodeValue;
        RE.lastIndex = 0;
        if (!RE.test(text)) return;
        var parent = node.parentElement;
        if (!parent || parent.closest(SKIP)) return;
        RE.lastIndex = 0;
        var frag = document.createDocumentFragment();
        var last = 0, m;
        while ((m = RE.exec(text))) {
            if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
            frag.appendChild(build(m[0]));
            last = m.index + m[0].length;
        }
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        parent.replaceChild(frag, node);
    }

    function scan(root) {
        if (root.nodeType === 3) { swapTextNode(root); return; }
        if (root.nodeType !== 1 || root.closest(SKIP)) return;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        var list = [], n;
        while ((n = walker.nextNode())) list.push(n);
        list.forEach(swapTextNode);
    }

    var pending = [];
    var queued = false;
    function flush() {
        queued = false;
        var batch = pending;
        pending = [];
        batch.forEach(function (n) { if (n.isConnected) scan(n); });
    }

    function init() {
        scan(document.body);
        new MutationObserver(function (records) {
            records.forEach(function (r) {
                if (r.type === 'characterData') pending.push(r.target);
                else r.addedNodes.forEach(function (n) { pending.push(n); });
            });
            if (!queued && pending.length) { queued = true; requestAnimationFrame(flush); }
        }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
