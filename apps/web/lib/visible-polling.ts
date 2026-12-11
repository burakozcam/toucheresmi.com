/** Poll only visible pages, serialize refreshes and cancel work on cleanup. */
export function startVisiblePolling(
  task: (signal: AbortSignal) => Promise<void>,
  { intervalMs, events = [], immediate = true }: { intervalMs: number; events?: string[]; immediate?: boolean },
) {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: AbortController | undefined;
  let pending = false;
  const visible = () => document.visibilityState === "visible";
  const clear = () => { clearTimeout(timer); timer = undefined; };
  const schedule = () => {
    clear();
    if (!stopped && visible()) timer = setTimeout(() => { void refresh(); }, intervalMs);
  };
  const refresh = async (queue = false) => {
    if (stopped || !visible()) return;
    clear();
    if (running) { pending ||= queue; return; }
    const controller = new AbortController();
    running = controller;
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try { await task(controller.signal); }
    catch { /* The caller owns the error UI; a failed request may be retried. */ }
    finally {
      clearTimeout(timeout);
      running = undefined;
      if (!stopped && visible() && pending) { pending = false; void refresh(); }
      else schedule();
    }
  };
  let lastFocus=0;
  const focus = () => {if(Date.now()-lastFocus<5000)return;lastFocus=Date.now();void refresh();};
  const changed = () => { void refresh(true); };
  const visibility = () => {
    if (visible()) { pending = !!running; void refresh(); }
    else { clear(); running?.abort(); }
  };
  window.addEventListener("focus", focus);
  document.addEventListener("visibilitychange", visibility);
  for (const name of events) window.addEventListener(name, changed);
  if (immediate) void refresh(); else schedule();
  return () => {
    stopped = true;
    clear();
    running?.abort();
    window.removeEventListener("focus", focus);
    document.removeEventListener("visibilitychange", visibility);
    for (const name of events) window.removeEventListener(name, changed);
  };
}
