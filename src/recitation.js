export const ashura={id:'ziyarat-ashura',title:'Ziyarat Ashura · Imam Hussain (AS)',shortTitle:'Ziyarat Ashura',arabicTitle:'زيارة عاشوراء',kind:'Ziyarat',subtitle:'A salutation to Imam al-Husayn (AS)',reciter:'Ali Fani',duration:700.63,lineCount:136,audio:'audio/ziyarat-ashura-ali-fani.mp3',data:'data/recitations/ziyarat-ashura.json?timing=2',destination:'Ziyarat Ashura'};
export const ahd={id:'dua-ahd',slug:'dua-ahad',title:'Dua Ahad',shortTitle:'Dua Ahad',arabicTitle:'دعاء العهد',kind:'Dua',subtitle:'Supplication of Allegiance to Imam al-Mahdi (AJTF)',reciter:'Ali Fani',duration:516.127,lineCount:80,audio:'audio/dua-ahd-ali-fani.mp3',data:'data/recitations/dua-ahd.json?timing=2',destination:'Dua Ahad'};
export const noor={id:'dua-noor',title:'Dua Noor',shortTitle:'Dua Noor',arabicTitle:'دعاء النور',kind:'Dua',subtitle:'The Supplication of Light',reciter:'Ali Fani',duration:122.54,lineCount:16,audio:'audio/dua-noor-ali-fani.mp3',data:'data/recitations/dua-noor.json?timing=1',destination:'Dua Noor'};
export const recitations=[ashura,ahd,noor];
export const getRecitation=id=>recitations.find(track=>track.id===(id==='dua-ahad'?'dua-ahd':id));
export const recitationForDestination=name=>recitations.find(track=>track.destination===name||track.id===name||track.slug===name||(track.id==='dua-ahd'&&name==='Dua Ahd'));
export const progressKeyFor=id=>id===ashura.id?'nahjul-ashura-progress-v1':`nahjul-${id}-progress-v1`;
export const formatAudioTime=value=>{const seconds=Math.max(0,Math.floor(Number(value)||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`};
export function activeCueAt(lines,time){
 let low=0,high=lines.length-1,result=-1;
 while(low<=high){const middle=(low+high)>>1;if(lines[middle].start<=time){result=middle;low=middle+1}else high=middle-1}
 return result>=0&&time<lines[result].end?result:-1;
}
export function repeatCueAt(data,time){
 if(data?.opening&&time<data.opening.end)return -1;
 const lines=data?.lines||[];
 return time>=lines.at(-1)?.end?lines.length-1:Math.max(0,activeCueAt(lines,time));
}
export const recitationDefaults={follow:true,transliteration:true,translation:true,lineNumbers:true,arabicSize:38,translationSize:17,spacing:2.1,brightness:100,font:'Amiri Quran',repeat:'off',warm:false};
