const ModeHandler = (() => {
    const MODES = { FULL: 'full', DETAIL: 'detail' };
    let active = MODES.FULL;

    function apply(mode) {
        active = mode;
        document.documentElement.setAttribute('data-mode', mode);
        document.dispatchEvent(new CustomEvent('modechange', { detail: { mode } }));
    }

    function initialize() {
        const stored = StorageHandler.getMode();
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reducedMotion || stored === MODES.DETAIL) {
            active = MODES.DETAIL;
        } else {
            active = stored === MODES.FULL ? MODES.FULL : MODES.FULL;
        }

        apply(active);
    }

    function toggle() {
        const next = active === MODES.FULL ? MODES.DETAIL : MODES.FULL;
        apply(next);
        StorageHandler.setMode(next);
        return next;
    }

    function setMode(mode) {
        const normalized = mode === MODES.DETAIL ? MODES.DETAIL : MODES.FULL;
        apply(normalized);
        StorageHandler.setMode(normalized);
    }

    function getMode() { return active; }
    function isFull() { return active === MODES.FULL; }
    function isDetail() { return active === MODES.DETAIL; }

    return { MODES, initialize, toggle, setMode, getMode, isFull, isDetail };
})();