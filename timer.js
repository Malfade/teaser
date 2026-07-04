(function () {
  const STORAGE_KEY = "uga_teaser_state";

  function defaultState() {
    const duration = window.UGA_CONFIG?.DEFAULT_DURATION_MS ?? 7 * 24 * 60 * 60 * 1000;
    return {
      endTime: Date.now() + duration,
      totalDuration: duration,
      paused: false,
      pausedRemaining: null,
      finished: false,
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return defaultState();
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function getRemaining(state) {
    if (state.finished) return 0;
    if (state.paused && state.pausedRemaining !== null) return state.pausedRemaining;
    return Math.max(0, state.endTime - Date.now());
  }

  function formatRemaining(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    return {
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
      totalMs: ms,
    };
  }

  window.UGATimer = {
    STORAGE_KEY,
    loadState,
    saveState,
    defaultState,
    getRemaining,
    formatRemaining,

    start(state) {
      if (state.finished) return state;
      if (state.paused && state.pausedRemaining !== null) {
        state.endTime = Date.now() + state.pausedRemaining;
        state.pausedRemaining = null;
      }
      state.paused = false;
      saveState(state);
      return state;
    },

    pause(state) {
      if (state.finished || state.paused) return state;
      state.paused = true;
      state.pausedRemaining = Math.max(0, state.endTime - Date.now());
      saveState(state);
      return state;
    },

    reset(state) {
      const next = defaultState();
      saveState(next);
      return next;
    },

    setDuration(state, durationMs) {
      if (durationMs <= 0) return state;
      const next = {
        endTime: Date.now() + durationMs,
        totalDuration: durationMs,
        paused: false,
        pausedRemaining: null,
        finished: false,
      };
      saveState(next);
      return next;
    },

    finishNow(state) {
      const next = { ...state, finished: true, paused: false, pausedRemaining: 0, endTime: Date.now() };
      saveState(next);
      return next;
    },

    tick(state) {
      if (state.finished || state.paused) return state;
      const remaining = getRemaining(state);
      if (remaining <= 0) {
        state.finished = true;
        saveState(state);
      }
      return state;
    },

    getProgress(state) {
      const remaining = getRemaining(state);
      const elapsed = state.totalDuration - remaining;
      return state.totalDuration > 0 ? Math.min(100, (elapsed / state.totalDuration) * 100) : 0;
    },
  };
})();
