"use client";
import Link from "next/link";
import {useEffect,useState} from "react";

const listPath="/cevap-anahtarlari";
const key="ks-catalog-return";

export function rememberCatalog(detail:string){
  sessionStorage.setItem(key,JSON.stringify({list:location.pathname+location.search,detail,y:window.scrollY}));
}
function lastVisit(){
  try{
    const value=JSON.parse(sessionStorage.getItem(key)??"null");
    if(value && typeof value.list==="string" && value.list.split("?")[0]===listPath && Number.isFinite(value.y))return value;
  }catch{}
  return null;
}
export function restoreCatalog(){
  const saved=lastVisit();
  if(saved?.list!==location.pathname+location.search)return;
  window.scrollTo({top:saved.y,behavior:"instant"});
  sessionStorage.removeItem(key);
}
export default function CatalogReturn(){
  const [href,setHref]=useState(listPath);
  useEffect(()=>{
    const saved=lastVisit();
    if(saved?.detail===location.pathname)setHref(saved.list);
  },[]);
  return <Link className="header-link" href={href}>Tüm cevap anahtarları</Link>;
}
