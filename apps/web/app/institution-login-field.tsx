'use client';
import {useState} from 'react';
import {INSTITUTION_LOGIN_DOMAIN,institutionLoginAddress,institutionSignInAddress,institutionSignInLocal} from '../../api/lib/institution-login';

export default function InstitutionLoginField(){
 const [value,setValue]=useState(''),[legacy,setLegacy]=useState(false);
 function validate(input:HTMLInputElement){const v=input.value;input.setCustomValidity(!v|| (legacy?institutionSignInAddress(v):institutionLoginAddress(institutionSignInLocal(v)))?'':'Kurum adını veya tam @kurumsalsinav.com adresini girin. Farklı bir kayıtlı adres için eski kurum adresini seçin.');}
 return <div className="institution-login-field"><input type="hidden" name="institutionLegacy" value={String(legacy)}/><label htmlFor="institution-username">Kurum giriş adresi</label><div className="institution-address"><input id="institution-username" name="email" type={legacy?'email':'text'} value={value} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required placeholder={legacy?'Kayıtlı kurum adresi':'kurumadi'} aria-describedby={legacy?undefined:'institution-domain'} onChange={e=>{const next=legacy?e.target.value:institutionSignInLocal(e.target.value);setValue(next);e.target.setCustomValidity(!next||(legacy?institutionSignInAddress(next):institutionLoginAddress(next))?'':'Geçerli kurum giriş adresini girin.');}} onBlur={e=>validate(e.currentTarget)} onInvalid={e=>validate(e.currentTarget)}/>{!legacy&&<span id="institution-domain">@{INSTITUTION_LOGIN_DOMAIN}</span>}</div><button type="button" className="text-link institution-legacy" onClick={()=>{setValue('');setLegacy(v=>!v);}}>{legacy?'@kurumsalsinav.com adresiyle giriş':'Farklı uzantılı kayıtlı kurum adresi'}</button></div>;
}
