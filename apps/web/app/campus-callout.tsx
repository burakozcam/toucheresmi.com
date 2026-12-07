'use client';
import {useEffect,useState} from 'react';
import {API_URL} from '../lib/api';
import KDemo from './k-demo';
export default function CampusCallout(){const [open,setOpen]=useState(false);useEffect(()=>{let active=true,controller:AbortController|undefined;const check=async()=>{if(document.hidden)return;controller?.abort();controller=new AbortController();try{const r=await fetch(`${API_URL}/api/campus/status`,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(4000)])});const d=await r.json();if(active)setOpen(r.ok&&d.open===true)}catch{if(active)setOpen(false)}};void check();const timer=setInterval(check,5000);document.addEventListener('visibilitychange',check);return()=>{active=false;controller?.abort();clearInterval(timer);document.removeEventListener('visibilitychange',check)}},[]);return open?<KDemo/>:null}
