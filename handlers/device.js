const DeviceHandler = (() => {
    const TYPE = {
        DESKTOP: 'desktop',
        LAPTOP: 'laptop',
        TABLET: 'tablet',
        MOBILE: 'mobile'
    };

    const ASPECT = {
        ULTRAWIDE: 'ultrawide',
        WIDESCREEN: 'widescreen',
        STANDARD: 'standard',
        PORTRAIT: 'portrait'
    };

    let profile = null;
    let resizeTimer = null;

    function classify() {
        const ua = navigator.userAgent;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const ratio = w / h;
        const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        const mobileUA = /Android.*Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
        const tabletUA = /iPad|Android(?!.*Mobile)/i.test(ua);

        let type;
        if (mobileUA) {
            type = TYPE.MOBILE;
        } else if (tabletUA || (hasTouch && w >= 600 && w < 1024)) {
            type = TYPE.TABLET;
        } else if (w >= 1024 && w < 1440) {
            type = TYPE.LAPTOP;
        } else {
            type = TYPE.DESKTOP;
        }

        let aspect;
        if (ratio > 2.1) {
            aspect = ASPECT.ULTRAWIDE;
        } else if (ratio >= 1.6) {
            aspect = ASPECT.WIDESCREEN;
        } else if (ratio >= 1.0) {
            aspect = ASPECT.STANDARD;
        } else {
            aspect = ASPECT.PORTRAIT;
        }

        return {
            type,
            aspect,
            width: w,
            height: h,
            ratio: parseFloat(ratio.toFixed(3)),
            touch: hasTouch,
            dpr: window.devicePixelRatio || 1,
            timestamp: Date.now()
        };
    }

    function commit(p) {
        document.documentElement.setAttribute('data-device', p.type);
        document.documentElement.setAttribute('data-aspect', p.aspect);
        document.documentElement.setAttribute('data-input', p.touch ? 'touch' : 'pointer');
        StorageHandler.setDeviceProfile(p);
    }

    function onResize() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            profile = classify();
            commit(profile);
            document.dispatchEvent(new CustomEvent('devicechange', { detail: profile }));
        }, 220);
    }

    function initialize() {
        profile = classify();
        commit(profile);
        window.addEventListener('resize', onResize, { passive: true });
        return Object.assign({}, profile);
    }

    function getProfile() {
        return profile ? Object.assign({}, profile) : null;
    }

    function is(type) { return profile && profile.type === type; }
    function isMobile() { return is(TYPE.MOBILE); }
    function isTablet() { return is(TYPE.TABLET); }
    function isLaptop() { return is(TYPE.LAPTOP); }
    function isDesktop() { return is(TYPE.DESKTOP); }

    return { TYPE, ASPECT, initialize, getProfile, is, isMobile, isTablet, isLaptop, isDesktop };
})();