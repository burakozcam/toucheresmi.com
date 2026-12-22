/** Invalid account state may clear credentials; it cannot gate anonymous content. */
export function sessionRedirectRequired(pathname:string){return pathname==='/panel'||pathname.startsWith('/panel/')||pathname==='/sonuclarim'||pathname.startsWith('/sonuclarim/');}
