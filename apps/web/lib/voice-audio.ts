export type VoiceAudioSource='none'|'microphone'|'piper'|'device-tts'|'native-tts';
export type VoiceAudioFrame={source:VoiceAudioSource;available:boolean;rms:number;envelope:number;low:number;mid:number;high:number;onset:number};
export const silentVoiceAudio=(source:VoiceAudioSource='none'):VoiceAudioFrame=>({source,available:false,rms:0,envelope:0,low:0,mid:0,high:0,onset:0});
export const smoothEnvelope=(previous:number,target:number,seconds:number)=>previous+(target-previous)*(1-Math.exp(-Math.min(.25,Math.max(0,seconds))/(target>previous?.045:.20)));
/** Numeric, ephemeral signal only. Never records or retains microphone PCM. */
export class VoiceAudioMonitor{
 private analyser:AnalyserNode|null=null;private context:AudioContext|null=null;private samples:Float32Array<ArrayBuffer>|null=null;private bins:Uint8Array<ArrayBuffer>|null=null;private source:VoiceAudioSource='none';private envelope=0;private last=0;private rate=48000;
 attach(context:AudioContext,node:AudioNode,source:'microphone'|'piper'|'device-tts'){
  const analyser=context.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.5;node.connect(analyser);
  this.analyser=analyser;this.context=context;this.source=source;this.rate=context.sampleRate;this.samples=new Float32Array(analyser.fftSize);this.bins=new Uint8Array(analyser.frequencyBinCount);this.envelope=0;this.last=0;
  let closed=false;return()=>{if(closed)return;closed=true;try{node.disconnect(analyser)}catch{}analyser.disconnect();if(this.analyser===analyser){this.analyser=null;this.context=null;this.samples=this.bins=null;this.source='none';this.envelope=0;this.last=0}};
 }
 native(){this.source='native-tts';return()=>{if(!this.analyser)this.source='none'}}
 read(now=performance.now()):VoiceAudioFrame{
  if(!this.analyser||!this.samples||!this.bins||this.context?.state!=='running')return silentVoiceAudio(this.source);
  this.analyser.getFloatTimeDomainData(this.samples);this.analyser.getByteFrequencyData(this.bins);let sum=0;for(const v of this.samples)sum+=v*v;const rms=Math.sqrt(sum/this.samples.length),target=Math.min(1,rms*5),before=this.envelope;
  this.envelope=smoothEnvelope(before,target,this.last?Math.max(0,(now-this.last)/1000):1/30);this.last=now;
  const band=(from:number,to:number)=>{const start=Math.ceil(from*this.analyser!.fftSize/this.rate),end=Math.min(this.bins!.length,Math.ceil(to*this.analyser!.fftSize/this.rate));let total=0;for(let i=start;i<end;i++)total+=this.bins![i]/255;return end>start?total/(end-start):0};
  return {source:this.source,available:true,rms,envelope:this.envelope,low:band(70,350),mid:band(350,2200),high:band(2200,6500),onset:Math.min(1,Math.max(0,this.envelope-before)*6)};
 }
}
