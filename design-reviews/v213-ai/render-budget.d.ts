export type RenderProfile={readonly name:string;readonly cap:number;readonly fps:number;readonly detail:number;readonly layers:number};
export const renderProfiles:readonly RenderProfile[];
export function initialRenderTier(device?:{renderer?:string;cores?:number;memory?:number;mobile?:boolean;saveData?:boolean}):number;
export class RenderBudget{
 constructor(tier?:number,adaptive?:boolean);
 tier:number;
 profile():RenderProfile;
 observe(gap:number,gpu:number|null,now:number):boolean;
}
