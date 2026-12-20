import fs from 'node:fs';
import {chromium} from '@playwright/test';

// Render the code-native brand mark at each size; retain a multi-size ICO fallback.
const svg=fs.readFileSync(new URL('../public/favicon.svg',import.meta.url),'utf8');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 const icons=[];
 for(const size of [16,32,48,180]){
  const data=await page.evaluate(async({svg,size})=>{
   const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await image.decode();
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.getContext('2d').drawImage(image,0,0,size,size);
   return canvas.toDataURL('image/png').split(',')[1];
  },{svg,size});
  const bytes=Buffer.from(data,'base64');
  if(size===32)fs.writeFileSync(new URL('../public/favicon-32x32.png',import.meta.url),bytes);
  if(size===180)fs.writeFileSync(new URL('../public/apple-touch-icon.png',import.meta.url),bytes);
  else icons.push({size,bytes});
 }
 const header=Buffer.alloc(6+16*icons.length);header.writeUInt16LE(1,2);header.writeUInt16LE(icons.length,4);
 let offset=header.length;
 icons.forEach(({size,bytes},index)=>{const at=6+index*16;header[at]=header[at+1]=size;header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);header.writeUInt32LE(bytes.length,at+8);header.writeUInt32LE(offset,at+12);offset+=bytes.length});
 fs.writeFileSync(new URL('../public/favicon.ico',import.meta.url),Buffer.concat([header,...icons.map(icon=>icon.bytes)]));
 console.log('Created SVG-based PNG, Apple touch icon and 16/32/48px ICO assets.');
}finally{await browser.close()}
