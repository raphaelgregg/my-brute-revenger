// Efeitos sonoros gerados com WebAudio (nenhum arquivo de áudio). Só tocam após um clique do usuário.
const Sfx = (() => {
  let ctx = null, muted = false;
  try { muted = localStorage.getItem('mybrute.muted') === '1'; } catch (e) { /* ignora */ }
  const ac = () => {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  function tone(freq, dur, type = 'square', vol = 0.1, to = 0, delay = 0) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq = 1200, delay = 0) {
    const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + delay;
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination); src.start(t);
  }
  const sounds = {
    click: () => tone(620, 0.05, 'triangle', 0.08),
    hit: () => { noise(0.09, 0.35, 900); tone(160, 0.1, 'square', 0.1, 70); },
    crit: () => { noise(0.18, 0.45, 700); tone(320, 0.16, 'sawtooth', 0.12, 90); tone(90, 0.25, 'square', 0.12, 50); },
    block: () => { tone(980, 0.07, 'triangle', 0.12); tone(1400, 0.09, 'triangle', 0.08, 0, 0.03); },
    evade: () => noise(0.14, 0.12, 3000),
    heal: () => { tone(520, 0.12, 'sine', 0.1, 780); },
    win: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.18, 'square', 0.09, 0, i * 0.12)),
    lose: () => { tone(330, 0.3, 'sawtooth', 0.09, 160); tone(220, 0.45, 'sawtooth', 0.09, 90, 0.25); },
    levelup: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, 0, i * 0.08)),
  };
  return {
    get muted() { return muted; },
    play(n) { if (!muted && sounds[n]) sounds[n](); },
    toggle() { muted = !muted; try { localStorage.setItem('mybrute.muted', muted ? '1' : '0'); } catch (e) { /* ignora */ } if (!muted) sounds.click(); return muted; },
  };
})();
