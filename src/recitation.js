export const ashura={id:'ziyarat-ashura',title:'Ziyarat Ashura · Imam Hussain (AS)',arabicTitle:'زيارة عاشوراء',reciter:'Ali Fani',duration:700.63,audio:'audio/ziyarat-ashura-ali-fani.mp3',data:'data/recitations/ziyarat-ashura.json?timing=2'};
export const formatAudioTime=value=>{const seconds=Math.max(0,Math.floor(Number(value)||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`};
export function activeCueAt(lines,time){
 let low=0,high=lines.length-1,result=-1;
 while(low<=high){const middle=(low+high)>>1;if(lines[middle].start<=time){result=middle;low=middle+1}else high=middle-1}
 return result>=0&&time<lines[result].end?result:-1;
}
export const recitationDefaults={follow:true,transliteration:true,translation:true,lineNumbers:true,arabicSize:38,translationSize:17,spacing:2.1,brightness:100,font:'Amiri Quran',repeat:'off',warm:false};
