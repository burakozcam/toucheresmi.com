export function countdownRemaining(date:string,time:string,now=Date.now()){
 const target=Date.parse(`${date}T${time}:00+03:00`);if(!Number.isFinite(target))return null;const seconds=Math.max(0,Math.floor((target-now)/1000));return {days:Math.floor(seconds/86400),hours:Math.floor(seconds%86400/3600),minutes:Math.floor(seconds%3600/60),seconds:seconds%60,finished:now>=target};
}
