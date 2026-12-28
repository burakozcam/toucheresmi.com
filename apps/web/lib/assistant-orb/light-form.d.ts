export class LightForm {
 constructor(canvas:HTMLCanvasElement,onError:(message:string)=>void,options?:{tier?:number;adaptive?:boolean});
 gl:WebGL2RenderingContext;
 setConcept(value:number):void;
 setMotion(value:number):void;
 setActivity(value:number):void;
 stats():{frames:number;activity:number;glError:number;profile:{name:string;fps:number;cap:number;detail:number;layers:number};gpuMs:number|null;frameCpuMs:number;renderer:string;resources:{raf:number;queries:number;buffers:number;programs:number}};
 setTheme(light:boolean):void;
 setRunning(value:boolean):void;
 dispose():void;
}
