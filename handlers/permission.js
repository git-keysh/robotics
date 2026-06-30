const PermissionHandler = (() => {
    const caps = {
        audio: false,
        videoAutoplay: false,
        videoPlay: false,
        webgl: false,
        intersectionObserver: false,
        resizeObserver: false,
        pointer: false
    };

    async function probeAutoplay() {
        try {
            const v = document.createElement('video');
            v.muted = true;
            v.src = 'data:video/mp4;base64,AAAAIGZ0eXBtcDQyAAAAAG1wNDJtcDQxaXNvbWF2YzEAAATK';
            await v.play();
            v.pause();
            caps.videoAutoplay = true;
        } catch (e) {
            caps.videoAutoplay = false;
        }
    }

    async function probeAudio() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            await ctx.close();
            caps.audio = true;
        } catch (e) {
            caps.audio = false;
        }
    }

    function probeWebGL() {
        try {
            const canvas = document.createElement('canvas');
            caps.webgl = !!(
                canvas.getContext('webgl') ||
                canvas.getContext('experimental-webgl')
            );
        } catch (e) {
            caps.webgl = false;
        }
    }

    function probeObservers() {
        caps.intersectionObserver = 'IntersectionObserver' in window;
        caps.resizeObserver = 'ResizeObserver' in window;
    }

    function probeVideo() {
        const v = document.createElement('video');
        caps.videoPlay = typeof v.play === 'function';
    }

    function probePointer() {
        caps.pointer = window.matchMedia('(pointer: fine)').matches;
    }

    async function initialize() {
        probeWebGL();
        probeObservers();
        probeVideo();
        probePointer();
        await Promise.allSettled([probeAutoplay(), probeAudio()]);
        return Object.assign({}, caps);
    }

    function getCapabilities() {
        return Object.assign({}, caps);
    }

    function can(feature) {
        return caps[feature] === true;
    }

    return { initialize, getCapabilities, can };
})();