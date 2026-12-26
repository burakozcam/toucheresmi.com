/* Original microphone transport. Only transient normalized PCM crosses into the ASR worker. */
class KsVoicePcm extends AudioWorkletProcessor {
 constructor(){super();this.chunk=new Float32Array(2048);this.at=0}
 process(inputs,outputs){
  const input=inputs[0]?.[0];
  if(input)for(let i=0;i<input.length;i++){
   this.chunk[this.at++]=input[i];
   if(this.at===this.chunk.length){this.port.postMessage(this.chunk.buffer,[this.chunk.buffer]);this.chunk=new Float32Array(2048);this.at=0}
  }
  for(const output of outputs)for(const channel of output)channel.fill(0);
  return true;
 }
}
registerProcessor('ks-voice-pcm',KsVoicePcm);
