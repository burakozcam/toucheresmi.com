/** Only the successful session's human name is suitable for the lock screen. */
export function sessionDisplayName(user?: { firstName?: unknown; lastName?: unknown } | null) {
  return [user?.firstName, user?.lastName].filter((part): part is string => typeof part === "string" && !part.includes("@")).map(part => part.trim()).filter(Boolean).join(" ");
}
export function istanbulGreeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", hourCycle: "h23" }).format(now));
  return hour < 5 || hour >= 22 ? "İyi geceler" : hour < 11 ? "Günaydın" : hour < 18 ? "İyi günler" : "İyi akşamlar";
}
/** Hand navigation to the next painted frame, without a timed loading screen. */
export function afterGreetingPaint(navigate: () => void) {
  let second = 0;
  const first = requestAnimationFrame(() => { second = requestAnimationFrame(navigate); });
  return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
}
/** Calendar context is Istanbul-based even when the browser is in another timezone. */
export function panelGreeting(now=new Date()){
 const weekday=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',weekday:'long'}).format(now);
 return `${istanbulGreeting(now)}.${weekday==='Monday'?' İyi haftalar!':weekday==='Saturday'||weekday==='Sunday'?' İyi hafta sonları!':''}`;
}
