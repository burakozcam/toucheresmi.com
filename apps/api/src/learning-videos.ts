import {learningSearch} from '../lib/learning-search';
/** Optional editorial links are independent of the always-available curriculum search. */
export const verifiedLearningVideos:readonly {grade:number;lesson:string;code:string;videoId:string;reviewedAt:string;source:string}[]=[];
export function learningVideo(grade:number|null,lesson:string,outcome:string,code:string){
 const match=verifiedLearningVideos.find(v=>v.grade===grade&&v.lesson===lesson&&v.code===code&&/^[-\w]{11}$/.test(v.videoId));
 return {searchUrl:learningSearch(grade,lesson,outcome),...(match?{videoId:match.videoId,videoEmbedded:process.env.YOUTUBE_EMBED_ENABLED==='true'}:{})};
}
