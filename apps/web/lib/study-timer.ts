export type StudyTimerState={version:1;phase:string;mode:'countdown'|'stopwatch';durationMs:number;elapsedMs:number;startedAt:number|null;exam:boolean};
import {lgsTiming} from '../../api/lib/exam-timing';
export const initialStudyTimer:StudyTimerState={version:1,phase:'verbal',mode:'countdown',durationMs:lgsTiming.verbal.minutes*60000,elapsedMs:0,startedAt:null,exam:false};
export function timerElapsed(state:StudyTimerState,now:number){return Math.max(0,state.elapsedMs+(state.startedAt===null?0:Math.max(0,now-state.startedAt)))}
export function timerRemaining(state:StudyTimerState,now:number){return Math.max(0,state.durationMs-timerElapsed(state,now))}
export function validTimer(value:unknown):value is StudyTimerState{const v=value as StudyTimerState;return !!v&&v.version===1&&['countdown','stopwatch'].includes(v.mode)&&typeof v.phase==='string'&&Number.isFinite(v.durationMs)&&v.durationMs>=0&&v.durationMs<=300*60000&&Number.isFinite(v.elapsedMs)&&v.elapsedMs>=0&&(v.startedAt===null||Number.isFinite(v.startedAt))&&typeof v.exam==='boolean'}
export function commandStudyTimer(state:StudyTimerState,command:{kind:'timer-start';minutes:number}|{kind:'timer-pause'},now:number,confirmed=false):{state:StudyTimerState;status:'applied'|'unchanged'|'confirm'|'blocked';message:string}{
 const reply=(status:'applied'|'unchanged'|'confirm'|'blocked',message:string,next=state)=>({state:next,status,message});
 if(!validTimer(state)||!Number.isFinite(now))return reply('blocked','Sayaç durumu doğrulanamadı.');
 if(state.exam&&state.startedAt!==null)return reply('blocked','Sınav düzeninde çalışan sayaç KAI tarafından durdurulamaz veya değiştirilemez.');
 if(command.kind==='timer-pause')return state.startedAt===null?reply('unchanged','Sayaç zaten duraklatılmış.'):reply('applied','Sayaç duraklatıldı.',{...state,elapsedMs:timerElapsed(state,now),startedAt:null});
 if(!Number.isInteger(command.minutes)||command.minutes<1||command.minutes>300)return reply('blocked','Geçerli bir süre gerekli.');
 if(state.phase==='custom'&&state.durationMs===command.minutes*60000&&state.startedAt!==null)return reply('unchanged','Bu süredeki sayaç zaten çalışıyor; yeniden başlatılmadı.');
 if(!confirmed&&(state.startedAt!==null||state.elapsedMs>0||state.exam))return reply('confirm','Mevcut sayaç yerine '+command.minutes+' dakikalık çalışma sayacı başlatılsın mı?');
 return reply('applied',command.minutes+' dakikalık çalışma sayacı başladı.',{...initialStudyTimer,phase:'custom',durationMs:command.minutes*60000,startedAt:now});
}
