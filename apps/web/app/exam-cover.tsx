"use client";
import {answerKeyLevel} from '../lib/answer-key';
import {displayExamName} from '../lib/display-exam-name';
import {API_URL} from "../lib/api";
import ExamPublisherLogo,{type ExamPublisher} from "./exam-publisher-logo";
import UiIcon from "./ui-icon";

import { useState } from "react";
export type CoverExam = { examName: string; grade: number;educationLevel?:string;examType?:string|null;gradeLevels?:number[]; coverImage?: string | null; publisher: ExamPublisher };
export default function ExamCover({ item }: { item: CoverExam }) {
  const [failed, setFailed] = useState<string|null>(null);
  return <div className="book-cover"><ExamPublisherLogo publisher={item.publisher} fallback={item.coverImage && item.coverImage!==failed ? <img src={item.coverImage.startsWith("/api/")?API_URL+item.coverImage:item.coverImage} alt={`${item.publisher.name} · ${item.examName} · ${answerKeyLevel(item)} sınav kapağı`} loading="lazy" width="450" height="600" onError={() => setFailed(item.coverImage??null)} /> : <div className="default-book-cover"><span>{item.publisher.name}</span><strong>{displayExamName(item.examName,{publisherName:item.publisher.name,grade:item.grade})}</strong><small>{answerKeyLevel(item)} <b aria-hidden="true"><UiIcon name="arrow"/></b></small></div>}/></div>;
}
