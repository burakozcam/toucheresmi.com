/** Institution scope is supplied by the caller. Leading zeroes carry no identity. */
export const studentNumberKey=(value:string)=>value.trim().replace(/^0+(?=\d)/,'');
