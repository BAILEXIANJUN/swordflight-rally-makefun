// A filtered, looping noise bed and short pentatonic chimes. Unlocked by input.
export class FlightAudio {
  muted = false;
  unlock() {
    if (!window.AudioContext) return;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const ctx = this.ctx = new AudioContext();
    this.bus = ctx.createGain();
    this.bus.gain.value = this.muted ? 0 : .52;
    this.bus.connect(ctx.destination);
    const wind = ctx.createBufferSource();
    const clip = ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const samples = clip.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    wind.buffer = clip;
    wind.loop = true;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    wind.connect(this.filter).connect(this.volume).connect(this.bus);
    wind.start();
  }
  toggle() {
    this.muted = !this.muted;
    if (this.ctx) this.bus.gain.setTargetAtTime(this.muted ? 0 : .52,this.ctx.currentTime,.02);
  }
  rush(speed) {
    if (!this.ctx || this.speed === speed) return;
    this.speed=speed;
    this.filter.frequency.setTargetAtTime(200+speed*24,this.ctx.currentTime,.18);
    this.volume.gain.setTargetAtTime(speed*.005,this.ctx.currentTime,.12);
  }
  cue(type) {
    if (!this.ctx || this.muted) return;
    const pitches = {
      launch:[293,440], gate:[659,880], gale:[440,659,988],
      calm:[523,659,784,1047], still:[1175,880,659], miss:[196,123],
      empty:[165,147], quiet:[249], finish:[392,523,659,784,1047],
    };
    const ctx=this.ctx;
    pitches[type]?.forEach((frequency,i) => {
      const note=ctx.createOscillator(), envelope=ctx.createGain();
      const t=ctx.currentTime+i*(type==='finish'?.125:.067);
      note.type=frequency<200?'triangle':'sine';
      note.frequency.value=frequency;
      envelope.gain.setValueAtTime(.0001,t);
      envelope.gain.exponentialRampToValueAtTime(.17,t+.015);
      envelope.gain.exponentialRampToValueAtTime(.0001,t+.68);
      note.connect(envelope).connect(this.bus);
      note.start(t); note.stop(t+.71);
    });
  }
}
