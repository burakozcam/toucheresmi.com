"use client";
import {useEffect,useId,useMemo,useState,type ReactNode} from "react";
import {locationKey,findProvince,resolveLocation} from "../../../api/lib/turkey-locations";
export type LocationSchool={id:string;name:string;city?:string|null;district?:string|null};
const key=(value?:string|null)=>locationKey(value)||"__missing__";
export default function SchoolLocationSelect({schools,value,onChange,disabled=false,label="Kurum",loading=false,renderSchools}:{schools:LocationSchool[];value:string;onChange:(id:string)=>void;disabled?:boolean;label?:string;loading?:boolean;renderSchools?:(schools:LocationSchool[])=>ReactNode}){
 const [city,setCity]=useState(""),[district,setDistrict]=useState("");const id=useId();
 useEffect(()=>{const selected=schools.find(s=>s.id===value);if(selected){setCity(key(selected.city));setDistrict(key(selected.district));}},[value,schools]);
 const locations=useMemo(()=>schools.map(school=>({school,city:key(school.city),district:key(school.district)})),[schools]);
 const cities=useMemo(()=>{
   const distinct=new Map<string,string>();
   for(const {school,city} of locations)if(!distinct.has(city))distinct.set(city,findProvince(school.city)?.name||school.city?.trim()||"İl bilgisi girilmemiş");
   return [...distinct].map(([id,name])=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
 },[locations]);
 const districts=useMemo(()=>{
   const distinct=new Map<string,string>();
   for(const row of locations)if(row.city===city&&!distinct.has(row.district))distinct.set(row.district,resolveLocation(row.school.city,row.school.district)?.district||row.school.district?.trim()||"İlçe bilgisi girilmemiş");
   return [...distinct].map(([id,name])=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
 },[locations,city]);
 const allCities=!!renderSchools&&!city,allDistricts=!!renderSchools&&!district;
 const filtered=useMemo(()=>locations.filter(row=>(allCities||row.city===city)&&(allDistricts||row.district===district)).map(row=>row.school),[locations,city,district,allCities,allDistricts]);
 return <div className="school-location-fields"><label htmlFor={`${id}-city`}>İl<select data-help-id="panel-school-location-select-1" id={`${id}-city`} aria-label="İl" value={city} disabled={disabled} onChange={e=>{setCity(e.target.value);setDistrict("");onChange("");}}><option value="">{loading&&!schools.length?"İller yükleniyor…":"İl seçin"}</option>{cities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label htmlFor={`${id}-district`}>İlçe<select data-help-id="panel-school-location-select-2" id={`${id}-district`} aria-label="İlçe" value={district} disabled={disabled||!city} onChange={e=>{setDistrict(e.target.value);onChange("");}}><option value="">İlçe seçin</option>{districts.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
 {renderSchools?renderSchools(filtered):<label htmlFor={`${id}-school`}>{label}<select data-help-id="panel-school-location-select-3" id={`${id}-school`} aria-label={label} value={value} disabled={disabled||!city||!district} onChange={e=>onChange(e.target.value)}><option value="">Kurum seçin</option>{filtered.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}</div>;
}
