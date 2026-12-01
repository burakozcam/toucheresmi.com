/** Reviewed curriculum matches only. Empty until editorial verification; never populated from search. */
export const verifiedLearningVideos:readonly {grade:number;lesson:string;code:string;videoId:string;reviewedAt:string;source:string}[]=[];
export function learningVideo(grade:number|null,lesson:string,outcome:string,code:string){
 const query=[grade?`${grade}. sınıf`:'',lesson,outcome,'konu anlatımı'].filter(Boolean).join(' ');
 const match=verifiedLearningVideos.find(v=>v.grade===grade&&v.lesson===lesson&&v.code===code&&/^[-\w]{11}$/.test(v.videoId));
 return {searchUrl:`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,...(match?{videoId:match.videoId,videoEmbedded:process.env.YOUTUBE_EMBED_ENABLED==='true'}:{})};
}
