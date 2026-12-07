// Visual handoff only. Contains neither identity nor proof of authorization.
let expires=0;
export function markPanelPreparation(){expires=Date.now()+30000}
export function panelPreparationPending(){return expires>Date.now()}
export function finishPanelPreparation(){expires=0}
