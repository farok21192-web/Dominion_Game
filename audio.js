/* DOMINION 2.0 — محرك المؤثرات الصوتية */
'use strict';
const SFX = {
    ctx: null, muted: false,
    play(kind = 'click') {
      if (this.muted) return;
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.connect(g); g.connect(this.ctx.destination);
        if (kind === 'click') { o.type = 'sine'; o.frequency.setValueAtTime(510, t); o.frequency.exponentialRampToValueAtTime(670, t + 0.04); g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); o.start(t); o.stop(t + 0.06); }
        else if (kind === 'done') { o.type = 'triangle'; o.frequency.setValueAtTime(392, t); o.frequency.setValueAtTime(523.25, t + 0.09); g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.start(t); o.stop(t + 0.31); }
        else if (kind === 'war') { o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(65, t + 0.3); g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); o.start(t); o.stop(t + 0.35); }
        else if (kind === 'launch') { o.type = 'sawtooth'; o.frequency.setValueAtTime(85, t); o.frequency.exponentialRampToValueAtTime(240, t + 0.45); g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.start(t); o.stop(t + 0.56); }
        else if (kind === 'battle') { o.type = 'triangle'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); g.gain.setValueAtTime(0.055, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.start(t); o.stop(t + 0.19); }
      } catch (e) {}
    }
  };

  /* السيناريوهات */
window.SFX = SFX;
