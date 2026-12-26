export const renderProfiles=Object.freeze([
 Object.freeze({name:'full',cap:640,fps:30,detail:2,layers:3}),
 Object.freeze({name:'balanced',cap:440,fps:24,detail:1,layers:3}),
 Object.freeze({name:'lean',cap:300,fps:18,detail:1,layers:3}),
 Object.freeze({name:'minimal',cap:192,fps:12,detail:0,layers:2})
]);
export function initialRenderTier({renderer='',cores=8,memory=8,mobile=false,saveData=false}={}){return /swiftshader|llvmpipe|software/i.test(renderer)||cores<=2||memory<=2?3:saveData?2:mobile||cores<=4||memory<=4?1:0}
/** Downward hysteresis within a call; next call re-evaluates the device. */
export class RenderBudget{
 constructor(tier=0,adaptive=true){this.tier=Math.max(0,Math.min(3,tier));this.adaptive=adaptive;this.since=0;this.samples=0;this.late=0;this.gpuTotal=0;this.gpuSamples=0}
 profile(){return renderProfiles[this.tier]}
 observe(gap,gpu,now){if(!this.adaptive||this.tier===3)return false;if(!this.since)this.since=now;const budget=1000/this.profile().fps;this.samples++;if(gap>budget*1.55)this.late++;if(Number.isFinite(gpu)&&gpu>0){this.gpuTotal+=gpu;this.gpuSamples++}if(this.samples<24||now-this.since<2200)return false;const overloaded=this.late/this.samples>.28||this.gpuSamples>8&&this.gpuTotal/this.gpuSamples>budget*.8;this.since=now;this.samples=this.late=this.gpuTotal=this.gpuSamples=0;if(overloaded){this.tier++;return true}return false}
}
