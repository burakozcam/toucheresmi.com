import {normalizePublisher} from '../../api/lib/publisher-match';
import type {OpticalQuestion} from './optical';
type Identity={name:string;grade:string;publisherId:string};
export function previewMetadata(current:Identity,result:{questions:OpticalQuestion[];grade?:number;publisher?:string;examName?:string},publishers:{id:string;name:string;active:boolean}[]){
 const warnings:string[]=[];let grade=current.grade,publisherId=current.publisherId;
 if(Number.isInteger(result.grade)&&result.grade!>=1&&result.grade!<=8){const source=String(result.grade);if(grade&&grade!==source){grade='';warnings.push('Dosya adı ve içerikteki sınıf farklı. Temel sınav bilgilerinden sınıfı seçin.')}else grade=source}
 if(result.publisher?.trim()){const matches=publishers.filter(p=>p.active&&normalizePublisher(p.name)===normalizePublisher(result.publisher!));if(matches.length===1){if(publisherId&&publisherId!==matches[0].id){publisherId='';warnings.push('Dosya adı ve içerikteki yayınevi farklı. Yayınevini seçin.')}else publisherId=matches[0].id}}
 const options=new Set(result.questions.map(q=>q.optionCount));if(options.has(undefined))warnings.push('Kaynakta seçenek sayısı belirtilmemiş. LGS için 4 seçeneği kontrol ederek onaylayın.');else if(options.size>1)warnings.push('Soruların seçenek sayıları farklı. Seçenek sayısını kontrol edin.');
 return {grade,publisherId,name:result.examName?.trim()||current.name,warnings};
}
