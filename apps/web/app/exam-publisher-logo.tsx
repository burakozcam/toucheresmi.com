'use client';
import {useCallback,useState,type ReactNode} from 'react';
import PublisherLogo from './publisher-logo';
export type ExamPublisher={id?:string;name:string;logo?:{updatedAt:string}|null;logoUpdatedAt?:string|null};
/** The publisher foreign key and batched logo metadata are the only identity source. */
export default function ExamPublisherLogo({publisher,fallback,className='exam-publisher-logo'}:{publisher:ExamPublisher;fallback:ReactNode;className?:string}){
 const [failed,setFailed]=useState<string|null>(null),version=publisher.logo?.updatedAt??publisher.logoUpdatedAt;
 const identity=publisher.id+':'+version;
 const unavailable=useCallback(()=>setFailed(identity),[identity]);
 if(!publisher.id||!version||failed===identity)return <>{fallback}</>;
 return <PublisherLogo key={identity} id={publisher.id} name={publisher.name} version={version} className={className} onUnavailable={unavailable}/>;
}
