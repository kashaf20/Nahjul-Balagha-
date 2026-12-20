import React,{useEffect,useRef,useState} from 'react';
import {MousePointer2,Highlighter,Pencil,StickyNote,Eraser,Undo2,Palette,Bookmark,UserRound,Type,Copy,Languages,ArrowLeftRight,BookOpen,FileText,List,Focus,SlidersHorizontal,Sun,ALargeSmall,AlignVerticalSpaceAround,Columns2,SunDim,RotateCcw,ArrowLeft,ArrowRight,ExternalLink,Check} from 'lucide-react';

export const readerGuideKey='nahjul-reader-tour-v1';
export function hasSeenReaderGuide(){try{return Boolean(localStorage.getItem(readerGuideKey))}catch{return false}}
export function rememberReaderGuide(status='complete'){try{localStorage.setItem(readerGuideKey,status)}catch{}}
export const guideSteps=[
 {title:'Meet your reading tools',description:'Start with the arrow, marker and pencil beside the page.',image:'annotation-tools',alt:'The actual reader toolbar showing Select, Marker, Pencil, Note, Eraser, colors and Undo.',caption:'These are the tools you’ll see beside your reading.',cards:[
  {icon:MousePointer2,title:'Select',text:'Read normally and select text without adding a mark.',how:'Choose the arrow, then drag over words to select them.'},
  {icon:Highlighter,title:'Marker',text:'Keep an exact word or passage highlighted in color.',how:'Choose Marker, then drag over the words. The highlight saves automatically.'},
  {icon:Pencil,title:'Pencil',text:'Draw a line, circle or freehand mark on the page.',how:'Choose Pencil and draw with your finger or mouse.'}]},
 {title:'Add a thought. Adjust a mark.',description:'Write a personal note or tidy up the marks on your page.',image:'highlight-example',alt:'An actual passage with selected words highlighted in gold.',caption:'A real highlight on a page of Letter 53.',cards:[
  {icon:StickyNote,title:'Note',text:'Attach your own reflection to a passage.',how:'Choose Note, select the words, write your note, then choose Save note.'},
  {icon:Eraser,title:'Eraser',text:'Remove an existing highlight, note mark or pencil stroke.',how:'Choose Eraser, then tap the mark you want to remove.'},
  {icon:Undo2,title:'Undo',text:'Remove the most recent mark on the current page.',how:'Tap Undo once to remove the last annotation. It is disabled when there are no marks.'}]},
 {title:'Keep your collection together',description:'Choose a color, save a whole passage, and find your study again.',image:'saved-study',alt:'An actual saved highlight card with its exact selected words and source reference.',caption:'Profile shows the exact words you highlighted.',cards:[
  {icon:Palette,title:'Color palette',text:'Choose gold, sage, rose or blue for your next mark.',how:'Tap a color before highlighting, drawing or adding a note.'},
  {icon:Bookmark,title:'Save passage',text:'Bookmark the whole letter, sermon or saying.',how:'Tap the bookmark beside the title or in the bottom toolbar. Tap it again to unsave.'},
  {icon:UserRound,title:'My saved study',text:'See separate sections for highlights, saved passages, notes and drawings.',how:'Open My saved study. Choose a saved card to return to its marked words.'}]},
 {title:'Make the text comfortable',description:'The toolbar above the page controls size, copying and language.',image:'reader-toolbar',alt:'The actual English, Arabic and Urdu language tabs, A minus and A plus text controls, and Copy button.',caption:'Your text controls are just above the reading page.',cards:[
  {icon:Type,title:'A− and A+',text:'Make the reading text smaller or larger.',how:'Tap A− or A+. Your preferred size is remembered.'},
  {icon:Copy,title:'Copy passage',text:'Copy the text on the current reading page.',how:'Tap the Copy icon, then paste the text wherever you need it.'},
  {icon:Languages,title:'Language tabs',text:'English is available. Arabic and Urdu are prepared for verified sources.',how:'Choose a language above the page. Use Continue in English while a translation is pending.'}]},
 {title:'Move through the book',description:'Page controls and passage controls do different jobs.',image:'reader-navigation',alt:'The actual Previous and Next page controls with a current-page counter.',caption:'This counter belongs to the pages within the current passage.',cards:[
  {icon:ArrowLeftRight,title:'Previous / Next page',text:'Move between pages within the current letter or passage.',how:'Use the buttons directly below the reading page. The counter shows your place.'},
  {icon:BookOpen,title:'Previous / Next passage',text:'Open the neighboring letter, sermon or saying.',how:'Use Previous letter or Next letter near the end of the reader.'},
  {icon:FileText,title:'Original PDF & sources',text:'Check the original book alongside the extracted text.',how:'Tap a PDF page reference, or open Source, edition & reading notes for the original PDF link.'}]},
 {title:'Your bottom reading toolbar',description:'Quick controls stay within reach while you read.',image:'reading-dock',alt:'The actual bottom reading toolbar with contents, bookmark, reading percentage, focus and Aa settings.',caption:'The percentage updates as you move through the passage.',cards:[
  {icon:List,title:'Contents',text:'See all pages in the current passage and your current page.',how:'Tap the list icon, then choose a page to jump straight to it.'},
  {icon:Focus,title:'Focus mode',text:'Hide surrounding navigation for a quieter reading space.',how:'Tap Focus. Use Exit focus mode to return to the full layout.'},
  {icon:SlidersHorizontal,title:'Reader settings',text:'Open appearance and text controls without leaving the passage.',how:'Tap Aa in the bottom toolbar. Close the panel when you’re finished.'}]},
 {title:'Set your reading style',description:'Find these three controls inside Reader settings.',image:'text-settings',alt:'The actual font selector and line-spacing slider inside Reader settings.',caption:'Open Text to reveal the font and line-spacing controls.',cards:[
  {icon:Sun,title:'Appearance',text:'Choose Light, Sepia, Gray or Dark to suit your surroundings.',how:'Open Reader settings and tap one of the four appearance buttons.'},
  {icon:ALargeSmall,title:'Font',text:'Choose Manrope, Georgia or Arial for reading.',how:'Open Reader settings → Text, then choose a font from the list.'},
  {icon:AlignVerticalSpaceAround,title:'Line spacing',text:'Give the lines more breathing room or bring them closer together.',how:'Open Text and move the Line spacing slider.'}]},
 {title:'A few finishing touches',description:'You’re ready to make this reading space your own.',image:'page-settings',alt:'The actual page-width, focus, brightness and reset controls in Reader settings.',caption:'Your reading preferences are remembered on this device.',cards:[
  {icon:Columns2,title:'Wide / Narrow page',text:'Adjust the width of the reading page.',how:'In Reader settings, tap Wide page or Narrow page to switch.'},
  {icon:SunDim,title:'Brightness',text:'Dim the reading page without changing your device brightness.',how:'Move the Brightness slider inside Reader settings.'},
  {icon:RotateCcw,title:'Reset reading settings',text:'Return font, size, spacing, width and brightness to their defaults.',how:'Tap Reset reading settings at the bottom of the panel.'}]}
];

export default function ReaderGuide({onFinish,onSkip,signedIn=false}){
 const [step,setStep]=useState(0),body=useRef(null),heading=useRef(null);
 const current=guideSteps[step],last=step===guideSteps.length-1;
 useEffect(()=>{body.current?.scrollTo({top:0});heading.current?.focus({preventScroll:true})},[step]);
 useEffect(()=>{
  const keydown=event=>{
   if(event.ctrlKey||event.metaKey||event.altKey||event.target.closest('input,textarea,select'))return;
   if(event.key==='ArrowRight'){event.preventDefault();setStep(value=>Math.min(guideSteps.length-1,value+1))}
   if(event.key==='ArrowLeft'){event.preventDefault();setStep(value=>Math.max(0,value-1))}
  };
  window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);
 },[]);
 return <>
  <div className="reader-guide-body" ref={body}>
   <div className="reader-guide-intro"><span className="reader-guide-eyebrow">A QUICK TOUR OF YOUR READER</span><h2 id="study-login-title" ref={heading} tabIndex={-1}>{current.title}</h2><p id="study-login-description">{current.description}</p></div>
   <div className="reader-guide-layout" key={step}>
    <figure className="reader-guide-preview"><div className="reader-guide-preview-label"><span><i/>INSIDE THE READER</span><span>{String(step+1).padStart(2,'0')}</span></div><div className="reader-guide-image"><img src={`${import.meta.env.BASE_URL}tutorial/${current.image}.png`} alt={current.alt} decoding="async"/></div><figcaption>{current.caption}</figcaption><a href={`${import.meta.env.BASE_URL}tutorial/${current.image}.png`} target="_blank" rel="noreferrer">View full screenshot<ExternalLink size={12}/></a><div className="reader-guide-tip"><Check size={14}/><span>{signedIn?'You can reopen this tour anytime from Reader guide.':'Reading is open to everyone. After the tour, you can sign in to sync your study.'}</span></div></figure>
    <ol className="reader-guide-cards" aria-label="Three controls in this step">{current.cards.map(({icon:Icon,title,text,how},index)=><li key={title}><span className="reader-guide-icon"><Icon size={21} strokeWidth={1.6}/><small>{index+1}</small></span><div><h3>{title}</h3><p>{text}</p><span className="reader-guide-how"><MousePointer2 size={12}/><span>{how}</span></span></div></li>)}</ol>
   </div>
  </div>
  <footer className="reader-guide-footer"><div className="reader-guide-progress"><span aria-live="polite">Step {step+1} of {guideSteps.length}</span><div aria-label="Guide progress">{guideSteps.map((item,index)=><button key={item.title} aria-label={`Go to guide step ${index+1}`} aria-current={index===step?'step':undefined} className={index<=step?'is-visited':''} onClick={()=>setStep(index)}/>)}</div><button className="reader-guide-skip" onClick={onSkip}>{signedIn?'Close guide':'Skip tour'}</button></div><div className="reader-guide-navigation"><button className="secondary" onClick={()=>setStep(value=>value-1)} disabled={step===0}><ArrowLeft size={16}/>Back</button><button className="primary" onClick={()=>last?onFinish():setStep(value=>value+1)}>{last?(signedIn?'Start reading':'Continue to login'):'Next'}<ArrowRight size={16}/></button></div></footer>
 </>;
}
