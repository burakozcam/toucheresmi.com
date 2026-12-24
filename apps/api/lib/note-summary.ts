/** Extractive summary only: no unsupported explanation, grading or invented facts. */
export function summarizeStudentNote(text:string){return (text.match(/[^.!?]+[.!?]?/g)??[]).slice(0,3).map(sentence=>sentence.trim()).filter(Boolean).join(' ')||'Özetlemek için not metnini ekleyebilirsin.'}
