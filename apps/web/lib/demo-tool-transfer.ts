import {validKaiToolCommand,type StudyToolCommand} from '../../api/lib/kai-tools';
type DemoTool='notes'|'wrong'|'timer';
let pending:{tool:DemoTool;request:StudyToolCommand;createdAt:number}|null=null;
/** Fictional demo navigation only; no URL payload, storage or student API writes. */
export function queueDemoTool(tool:DemoTool,request?:StudyToolCommand,now=performance.now()){
 pending=request&&typeof request.id==='string'&&request.id.length<=80&&validKaiToolCommand(request.command)?{tool,request,createdAt:now}:null;
}
export function takeDemoTool(now=performance.now()){
 const value=pending;pending=null;
 return value&&Number.isFinite(now)&&now>=value.createdAt&&now-value.createdAt<15000?{tool:value.tool,request:value.request}:undefined;
}
