/** Academic labels only. Student numbers never use this normalization. */
export function academicGradeKey(value:unknown){const text=String(value??'').normalize('NFKC').trim();if(/^\d{1,2}$/.test(text))return String(Number(text));return text.toLocaleUpperCase('tr-TR')==='MEZUN'?'13':text.toLocaleUpperCase('tr-TR');}
export function academicBranchKey(value:unknown){return String(value??'').normalize('NFKC').trim().toLocaleUpperCase('tr-TR');}
