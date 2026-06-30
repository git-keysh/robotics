const StorageHandler = (() => {
    const PREFIX = 'wss_robotics_';

    const KEYS = {
        VISIT_COUNT: 'visit_count',
        THEME: 'theme',
        INTRO_COMPLETE: 'intro_complete',
        DEVICE_PROFILE: 'device_profile',
        USER_SETTINGS: 'user_settings',
        MODE: 'experience_mode'
    };

    const mem = {};

    const supported = (() => {
        try {
            const k = '__wss_test__';
            localStorage.setItem(k, '1');
            localStorage.removeItem(k);
            return true;
        } catch (e) {
            return false;
        }
    })();

    function prefixed(name) {
        return PREFIX + name;
    }

    function get(name) {
        if (supported) {
            try {
                const raw = localStorage.getItem(prefixed(name));
                return raw !== null ? JSON.parse(raw) : null;
            } catch (e) {
                return mem[name] !== undefined ? mem[name] : null;
            }
        }
        return mem[name] !== undefined ? mem[name] : null;
    }

    function set(name, value) {
        if (supported) {
            try {
                localStorage.setItem(prefixed(name), JSON.stringify(value));
                return;
            } catch (e) {}
        }
        mem[name] = value;
    }

    function remove(name) {
        if (supported) {
            try {
                localStorage.removeItem(prefixed(name));
            } catch (e) {}
        }
        delete mem[name];
    }

    function incrementVisitCount() {
        const count = (get(KEYS.VISIT_COUNT) || 0) + 1;
        set(KEYS.VISIT_COUNT, count);
        return count;
    }

    function getVisitCount() {
        return get(KEYS.VISIT_COUNT) || 0;
    }

    function setIntroComplete(value) {
        set(KEYS.INTRO_COMPLETE, !!value);
    }

    function isIntroComplete() {
        return get(KEYS.INTRO_COMPLETE) === true;
    }

    function setDeviceProfile(profile) {
        set(KEYS.DEVICE_PROFILE, profile);
    }

    function getDeviceProfile() {
        return get(KEYS.DEVICE_PROFILE);
    }

    function setMode(mode) {
        set(KEYS.MODE, mode);
    }

    function getMode() {
        return get(KEYS.MODE) || 'full';
    }

    function setUserSettings(settings) {
        const current = get(KEYS.USER_SETTINGS) || {};
        set(KEYS.USER_SETTINGS, Object.assign({}, current, settings));
    }

    function getUserSettings() {
        return get(KEYS.USER_SETTINGS) || {};
    }

    function setCachedData(cacheKey, data, ttlMs) {
        set('cache_' + cacheKey, {
            data,
            expires: ttlMs ? Date.now() + ttlMs : null
        });
    }

    function getCachedData(cacheKey) {
        const entry = get('cache_' + cacheKey);
        if (!entry) return null;
        if (entry.expires && Date.now() > entry.expires) {
            remove('cache_' + cacheKey);
            return null;
        }
        return entry.data;
    }

    function clearAll() {
        if (supported) {
            Object.keys(localStorage)
                .filter(k => k.startsWith(PREFIX))
                .forEach(k => localStorage.removeItem(k));
        }
        Object.keys(mem).forEach(k => delete mem[k]);
    }

    return {
        KEYS,
        get,
        set,
        remove,
        incrementVisitCount,
        getVisitCount,
        setIntroComplete,
        isIntroComplete,
        setDeviceProfile,
        getDeviceProfile,
        setMode,
        getMode,
        setUserSettings,
        getUserSettings,
        setCachedData,
        getCachedData,
        clearAll
    };
})();