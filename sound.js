"use strict";

// 効果音。音声ファイルは使わず、その場で合成する。最初はオフ
const sound = (() => {
  let ctx = null;

  function note(freq, at, length, volume, type) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + at;
    osc.type = type || "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  const tunes = {
    pick() { note(660, 0, 0.08, 0.06); },
    correct() { note(784, 0, 0.18, 0.16); note(1175, 0.09, 0.32, 0.16); },
    wrong() { note(247, 0, 0.16, 0.12, "sine"); note(208, 0.1, 0.22, 0.12, "sine"); },
    hint() { note(988, 0, 0.12, 0.08, "sine"); note(1319, 0.08, 0.2, 0.08, "sine"); },
    clear() {
      [523, 587, 659, 784, 880, 1047].forEach((f, i) => note(f, i * 0.11, 0.35, 0.15));
      [523, 784, 1319].forEach((f) => note(f, 0.75, 1.1, 0.1));
    },
  };

  return {
    play(name) {
      if (!store.data.sound) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        tunes[name]();
      } catch (_) { /* 音が出せない環境では黙って続ける */ }
    },
  };
})();
