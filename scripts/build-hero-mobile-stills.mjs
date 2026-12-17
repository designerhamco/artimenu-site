/** Crop actual catalog screenshots; do not redraw product UI or change customer data. */
import sharp from 'sharp';
import {mkdir,writeFile} from 'node:fs/promises';
// Usage: node scripts/build-hero-mobile-stills.mjs /path/to/preview-captures
// Captures come from scripts/capture-hero-stills.mjs at 2x pixel density (2026-12-17).
// Every rect below is in CSS pixels; files keep twice as many pixels for sharp text on PC.
const S=2;
const input=(process.argv[2]??'/private/tmp/artimenu-hero-captures').replace(/\/$/,'')+'/',out='public/assets/hero-mobile-v1/';
await mkdir(out,{recursive:true});
const px=({left,top,width,height})=>({left:left*S,top:top*S,width:width*S,height:height*S});
const webp=pipeline=>pipeline.webp({quality:90,effort:5});
async function crop(name,source,rect,radius=0){
 let pipeline=sharp(input+source+'.png').extract(px(rect));
 if(radius){const {width:w,height:h}=px(rect),r=radius*S;const svg=Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h+r}" rx="${r}" fill="white"/></svg>`);pipeline=pipeline.ensureAlpha().composite([{input:svg,blend:'dest-in'}]);}
 await webp(pipeline).toFile(out+name+'.webp');
}
const COUNTER={width:1280,height:800,identityWidth:345,menu:{left:345,top:34,width:902,height:733,contentHeight:885},sale:{left:968,top:141,width:96,height:18}};
for(let i=1;i<=3;i++)await crop('counter-identity-'+i,'counter-'+i,{left:0,top:0,width:COUNTER.identityWidth,height:COUNTER.height});
// Stitch the contained menu: the whole window at scrollTop 0, then the rest from the bottom capture.
{
 const {left,top,width,height,contentHeight}=COUNTER.menu,rest=contentHeight-height;
 const first=await sharp(input+'counter-1.png').extract(px({left,top,width,height})).toBuffer();
 const last=await sharp(input+'counter-bottom.png').extract(px({left,top:top+height-rest,width,height:rest})).toBuffer();
 await webp(sharp({create:{width:width*S,height:contentHeight*S,channels:3,background:'#fff'}}).composite([{input:first,left:0,top:0},{input:last,left:0,top:height*S}])).toFile(out+'counter-menu.webp');
}
for(const n of ['dining-cover','dining-page-1','dining-page-2','phone-cart','phone-history'])await webp(sharp(input+n+'.png')).toFile(out+n+'.webp');
for(const n of ['call','wine'])await crop('dining-'+n,'dining-'+n,{left:160,top:112,width:500,height:400},16);
await crop('dining-sent','dining-sent',{left:160,top:191,width:500,height:321},16);
const ITEM={left:0,top:405,width:390,height:495};
await crop('phone-item','phone-item',ITEM,16);
await crop('phone-toast','phone-toast',{left:97,top:752,width:196,height:68},6);
await crop('phone-order-0','phone-top',{left:24,top:836,width:342,height:52},8);
await crop('phone-order-1','phone-toast',{left:24,top:836,width:342,height:52},8);
// A full-page browser capture includes its fixed Order button at y836. Replace it
// from an overlapping capture taken at scrollY675; do not paint over real menu copy.
const patch=await sharp(input+'phone-patch.png').extract(px({left:0,top:149,width:390,height:76})).toBuffer();
const clean=await sharp(input+'phone-full.png').composite([{input:patch,left:0,top:824*S}]).png().toBuffer();
const height=(await sharp(clean).metadata()).height/S,tileHeight=900,tiles=[];
for(let y=0;y<height;y+=tileHeight){const h=Math.min(tileHeight,height-y),name='phone-menu-'+tiles.length;await webp(sharp(clean).extract(px({left:0,top:y,width:390,height:h}))).toFile(out+name+'.webp');tiles.push({file:name+'.webp',top:y,width:390,height:h});}
await writeFile(out+'capture-manifest.json',JSON.stringify({version:2,captured:'2026-12-17',scale:S,source:'ArtiMenu public catalog previewOnly; current starter data',counter:COUNTER,dining:{width:820,height:512},phone:{width:390,height:900,contentHeight:height,item:ITEM,tiles}},null,2)+'\n');
console.log('phone contentHeight',height,'tiles',tiles.length);
