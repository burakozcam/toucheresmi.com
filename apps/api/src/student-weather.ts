export type StudentWeatherLocation={city:string|null;district:string|null};
const labels:Record<number,string>={0:'açık',1:'çoğunlukla açık',2:'parçalı bulutlu',3:'kapalı',45:'sisli',48:'sisli',51:'hafif çisenti',53:'çisenti',55:'yoğun çisenti',61:'hafif yağmurlu',63:'yağmurlu',65:'kuvvetli yağmurlu',71:'hafif karlı',73:'karlı',75:'kuvvetli karlı',80:'hafif sağanak',81:'sağanak',82:'kuvvetli sağanak',95:'gök gürültülü fırtına',96:'dolu ihtimalli fırtına',99:'kuvvetli dolulu fırtına'};
const normalized=(value:string)=>value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();

async function getJson(url:URL){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch(url,{signal:controller.signal,headers:{accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error(`Hava durumu sağlayıcısı HTTP ${response.status} döndürdü.`);
  return await response.json() as any;
 }finally{clearTimeout(timer);}
}

export async function studentWeather(location:StudentWeatherLocation|undefined,tomorrow:boolean){
 if(!location?.city?.trim()||!location.district?.trim())return 'Hava tahmini için il ve ilçe bilgisi bulunmuyor. Hangi il ve ilçedesin? Konum izni istemiyorum.';
 try{
  const geocode=new URL('https://geocoding-api.open-meteo.com/v1/search');
  geocode.search=new URLSearchParams({name:`${location.district}, ${location.city}`,count:'10',language:'tr',format:'json'}).toString();
  const matches=(await getJson(geocode)).results;
  const city=normalized(location.city),district=normalized(location.district);
  const places=Array.isArray(matches)?matches.filter((place:any)=>place.country_code==='TR'&&Number.isFinite(place.latitude)&&Number.isFinite(place.longitude)):[];
  const place=places.find((candidate:any)=>normalized(String(candidate.name??''))===district&&normalized(String(candidate.admin1??''))===city)
   ??places.find((candidate:any)=>normalized(String(candidate.admin1??''))===city&&normalized(String(candidate.name??''))===district)
   ??places.find((candidate:any)=>normalized(String(candidate.name??''))===city);
  if(!place)return `${location.city} ${location.district} için hava tahmini konumu eşleştirilemedi.`;
  const forecast=new URL('https://api.open-meteo.com/v1/forecast');
  forecast.search=new URLSearchParams({latitude:String(place.latitude),longitude:String(place.longitude),daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'Europe/Istanbul',forecast_days:'2'}).toString();
  const data=await getJson(forecast),daily=data.daily;
  if(!Array.isArray(daily?.time)||!Array.isArray(daily?.weather_code)||!Array.isArray(daily?.temperature_2m_min)||!Array.isArray(daily?.temperature_2m_max))return 'Hava durumu sağlayıcısından kullanılabilir tahmin alınamadı.';
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const target=new Date(`${today}T12:00:00+03:00`);if(tomorrow)target.setDate(target.getDate()+1);
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(target);
  const index=daily.time.indexOf(date),code=daily.weather_code[index],low=daily.temperature_2m_min[index],high=daily.temperature_2m_max[index];
  if(index<0||!Number.isFinite(code)||!Number.isFinite(low)||!Number.isFinite(high))return 'Hava durumu sağlayıcısından bu tarih için kullanılabilir tahmin alınamadı.';
  const rain=daily.precipitation_probability_max?.[index];
  return `${location.city} ${location.district} için ${tomorrow?'yarın':'bugün'} (${date}) tahmini: ${labels[code]??'hava koşulu kodu açıklanamıyor'}, ${low}–${high} °C${Number.isFinite(rain)?`, yağış olasılığı %${rain}`:''}.`;
 }catch(error){
  return error instanceof Error&&error.name==='AbortError'?'Hava tahmini zamanında alınamadı. Lütfen daha sonra yeniden sor.':'Hava durumu sağlayıcısından tahmin alınamadı. Lütfen daha sonra yeniden sor.';
 }
}
