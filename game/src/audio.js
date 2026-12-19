// A pentatonic score with plucked partials, a short echo and airspeed-driven
// wind. All envelopes run on the audio clock, even on a slow display.
const motif = [
  0,7,12,,14,12,7,, 4,,2,0, -5,, -3,,
  0,4,7,,12,14,16,, 19,,16,14,12,,7,,
  9,,12,16, 14,12,7,4, 2,,4,7, 9,,4,,
  0,,4,7, 12,9,7,2, 4,,2,-3, 0,,,
];
const cues = {
  takeoff:[0,7,12], ring:[7,12], gold:[7,12,16,19], jade:[12,16,19,24],
  ward:[4,7,14], light:[7,9,16,19], release:[7,4], skim:[4,12,19],
  rescue:[0,7,16,14,19], fire:[0,4,9,16], drop:[9,7,16],
  boost:[0,19], miss:[0,-3,-8], crash:[-5,-12,-17], hit:[-5,-9],
  land:[0,4,7,12,14,19], restart:[0,7], repaired:[0,7,12,19], click:[12]
};
export class FlightAudio {
  unlock(enabled) {
    this.enabled=enabled;
    if(!enabled||!window.AudioContext)return;
    if(this.ctx){
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
      return;
    }
    try{
      const c=this.ctx=new AudioContext();
      this.bus=c.createGain();
      this.bus.gain.value=.56;
      this.bus.connect(c.createDynamicsCompressor()).connect(c.destination);
      this.echo=c.createDelay(1);
      this.echo.delayTime.value=.27;
      const mix=c.createGain();mix.gain.value=.19;
      this.echo.connect(mix).connect(this.bus);
      const stream=c.createBufferSource();
      const noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      this.filter=c.createBiquadFilter();
      this.filter.type='lowpass';
      this.filter.Q.value=.64;
      this.wind=c.createGain();this.wind.gain.value=0;
      stream.buffer=noise;stream.loop=true;
      stream.connect(this.filter).connect(this.wind).connect(this.bus);
      stream.start();this.beat=0;this.next=c.currentTime+.18;
    }catch{this.ctx=null;}
  }
  volume(enabled) {
    this.enabled=enabled;
    if(this.ctx)this.bus.gain.setTargetAtTime(enabled?.56:0,this.ctx.currentTime,.022);
  }
  pluck(note,at,length,vol){
    const c=this.ctx,base=261.63*2**(note/12);
    const output=c.createGain();
    output.connect(this.bus);output.connect(this.echo);
    output.gain.setValueAtTime(0,at);
    output.gain.linearRampToValueAtTime(vol,at+.009);
    output.gain.exponentialRampToValueAtTime(.0001,at+length);
    for(const [harmonic,level] of [[1,1],[2.006,.24],[3.018,.12]]){
      const tone=c.createOscillator(),g=c.createGain();
      tone.frequency.setValueAtTime(base*harmonic*1.009,at);
      tone.frequency.exponentialRampToValueAtTime(base*harmonic,at+.05);
      g.gain.value=level;
      tone.connect(g).connect(output);tone.start(at);tone.stop(at+length+.01);
    }
  }
  cue(type){
    if(!this.ctx||!this.enabled)return;
    const t=this.ctx.currentTime;
    cues[type]?.forEach((note,i)=>this.pluck(note,t+i*(type==='land'?.14:.073),
      type==='click'?.23:type==='land'?1.4:.75,type==='click'?.055:.13));
    if(type==='hit'||type==='crash'||type==='boost'){
      this.filter.frequency.setValueAtTime(type==='boost'?2600:310,t);
      this.wind.gain.setTargetAtTime(.86,t,.008);
      this.wind.gain.setTargetAtTime(.12,t+.08,.18);
    }
  }
  update(run,live,paused) {
    if(!this.ctx||!this.enabled)return;
    const t=this.ctx.currentTime;
    const speed=live?run.p.speed:0;
    const gust=live?Math.abs(run.wind.x):0;
    this.filter.frequency.setTargetAtTime(160+speed*22+gust*13,t,.13);
    this.wind.gain.setTargetAtTime(speed*.0041+gust*.007,t,.14);
    if(paused)return;
    const urgent=live&&(run.course.sky==='storm'||run.qi<20);
    if(this.next<t-.2)this.next=t+.03;
    while(this.next<t+.2){
      const i=this.beat++%motif.length,root=urgent?-3:0;
      if(i%8===0)this.pluck([-12,-17,-15,-12,-20,-17,-15,-12][i/8]+root,this.next,2.84,.071);
      if(motif[i]!==undefined)this.pluck(motif[i]+root,this.next,1.48,live?.046:.06);
      this.next+=urgent?.245:live?.315:.392;
    }
  }
}
