import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import HomeHeroMotion from "../components/marketing/HomeHeroMotion";
import { heroSceneAtScroll,heroSceneScroll,HERO_CAFE_CHAPTERS,HERO_CAFE_SCREENS,HERO_CHAPTER_DURATION_MS,HERO_CHAPTER_PLAYBACK_MS,HERO_PLAYBACK_MS,HERO_COUNTER_TIMELINE,HERO_SALE_HIGHLIGHT,HERO_PHONE_TIMELINE,heroTween,heroPlaybackAt,heroPlaybackStartMs,heroScreenMatrix,heroScaleQuad,heroSaleZoom,heroSaleHighlightAt,heroDemoPhase,heroTemplateAt,heroPulseAt,heroPhoneValue,heroSegmentProgressAt,type HeroQuad} from "./hero-cafe-motion";

test("initial hero renders no nested applications and one capture per venue screen",()=>{
 const markup=renderToStaticMarkup(createElement(HomeHeroMotion));
 assert.doesNotMatch(markup,/<iframe\b/);
 assert.match(markup,/data-autoplay="false"/);
 assert.doesNotMatch(markup,/data-scroll-driven|data-live-scene|svh/);
 // 2026-12-18 (canvas HeroLeft): one headline whose word follows the scene, two actions, no captions or progress bar.
 assert.doesNotMatch(markup,/role="progressbar"|data-hero-segment|data-hero-skip/);
 assert.equal((markup.match(/<h1\b/g)??[]).length,1);
 assert.match(markup,/<span class="sr-only">메뉴판 하나로 천장 TV, 카운터, 테이블, 손님 휴대폰까지<\/span>/);
 assert.match(markup,/data-hero-word="true"[^>]*>천장 TV</);
 assert.match(markup,/<a class="primary" data-hero-start="true" href="\/templates">30일 무료로 시작<\/a>/);
 assert.match(markup,/<a class="secondary" data-hero-templates="true" href="\/templates">템플릿 둘러보기<\/a>/);
 // The first word is visible before any script runs.
 assert.doesNotMatch(markup,/data-hero-word="true" style="opacity:0/);
 // No scroll hint under the first screen (2026-12-30).
 assert.doesNotMatch(markup,/data-hero-scroll-cue|아래로 내려 보기/);
 assert.doesNotMatch(markup,/data-hero-dots|ARTIMENU ·/);
 assert.equal((markup.match(/data-hero-capture="true"/g)??[]).length,4);
 assert.doesNotMatch(markup,/hero-cafe-v2|expanded\.webp|data-hero-expanded/);
 assert.doesNotMatch(markup,/src="[^\"]*\/(?:counter|dining|phone-v3)\.webp"/);
 assert.match(markup,/data-presentation="pending"/);
 assert.equal((markup.match(/data-hero-ui-mask="/g)??[]).length,0);
 assert.equal((markup.match(/data-hero-composition="/g)??[]).length,1,"only the active chapter is server-rendered until device selection");
 assert.equal((markup.match(/src="\/assets\/hero-cafe-v1\/venue.webp"[^>]*data-hero-ambient/g)??[]).length,1,"only the person-free room may fill the surroundings");
 assert.match(markup,/data-hero-edge-source="mobile-flat"/);
});

test("the hero plays four scenes in 28 seconds by itself and repeats",()=>{
 assert.equal(HERO_CAFE_CHAPTERS.length,4);
 assert.deepEqual([...HERO_CHAPTER_PLAYBACK_MS],[4000,7000,7000,10000]);
 assert.equal(HERO_PLAYBACK_MS,28000);
 assert.deepEqual([0,1,2,3].map(heroPlaybackStartMs),[0,4000,11000,18000]);
 assert.deepEqual([-1,9,NaN].map(heroPlaybackStartMs),[0,18000,0]);
 for(let chapter=0;chapter<4;chapter++){
  const start=heroPlaybackStartMs(chapter);
  assert.deepEqual(heroPlaybackAt(start),{chapter,fraction:0});
  assert.equal(heroPlaybackAt(start+HERO_CHAPTER_PLAYBACK_MS[chapter]/2).chapter,chapter);
  assert.ok(Math.abs(heroPlaybackAt(start+HERO_CHAPTER_PLAYBACK_MS[chapter]/2).fraction-.5)<1e-10);
  if(chapter>0)assert.equal(heroPlaybackAt(start-.001).chapter,chapter-1);
 }
 assert.deepEqual(heroPlaybackAt(HERO_PLAYBACK_MS),{chapter:0,fraction:0},"after the last scene it starts again");
 assert.deepEqual(heroPlaybackAt(HERO_PLAYBACK_MS+4000),{chapter:1,fraction:0});
 for(const value of [-1,NaN,Infinity])assert.deepEqual(heroPlaybackAt(value),{chapter:0,fraction:0});
 assert.ok(heroPlaybackAt(HERO_PLAYBACK_MS-1).fraction<1);
});
test("projective screen overlays meet every authored device corner",()=>{
 for(const quad of [...HERO_CAFE_SCREENS.televisions,HERO_CAFE_SCREENS.venueTablet,HERO_CAFE_SCREENS.counter,HERO_CAFE_SCREENS.dining,HERO_CAFE_SCREENS.phone,HERO_CAFE_SCREENS.qrCode]) {
  const m=heroScreenMatrix(quad,1280,800).slice(9,-1).split(",").map(Number);
  [[0,0],[1280,0],[1280,800],[0,800]].forEach(([x,y],i)=>{
   const z=m[3]*x+m[7]*y+m[15];
   assert.ok(Math.abs((m[0]*x+m[4]*y+m[12])/z-quad[i][0])<.001);
   assert.ok(Math.abs((m[1]*x+m[5]*y+m[13])/z-quad[i][1])<.001);
  });
 }
 assert.throws(()=>heroScreenMatrix([[0,0],[0,0],[0,0],[0,0]] as HeroQuad,1280,800));
});
test("QR enlargement preserves the sticker center and every edge angle",()=>{
 const sticker=HERO_CAFE_SCREENS.qrCode,outline=heroScaleQuad(sticker,1.4);
 for(let axis=0;axis<2;axis++){
  assert.ok(Math.abs(outline.reduce((sum,p)=>sum+p[axis],0)-sticker.reduce((sum,p)=>sum+p[axis],0))<1e-8);
  for(let i=0;i<4;i++)assert.ok(Math.abs((outline[(i+1)%4][axis]-outline[i][axis])-(sticker[(i+1)%4][axis]-sticker[i][axis])*1.4)<1e-8);
 }
});
test("hero plays by itself with captured menus, follows the scroll one scene per step, and holds the last scene",()=>{
 const component=readFileSync(new URL("../components/marketing/HomeHeroMotion.tsx",import.meta.url),"utf8");
 const css=readFileSync(new URL("../components/marketing/HomeHeroMotion.module.css",import.meta.url),"utf8");
 assert.match(component,/requestAnimationFrame\(tick\)/);
 assert.match(component,/Math\.min\(100,/);
 assert.match(component,/const playing=loaded&&inView&&visible&&!reduced&&flat!==null/);
 assert.doesNotMatch(component,/HeroLiveMenu|<iframe|setInterval|setTimeout/);
 assert.match(component,/heroSceneAtScroll\(/);
 assert.match(component,/touching\.current\|\|now-lastScroll\.current<250/);
 assert.match(component,/HERO_SCENE_WORDS\.map\(\(word,index\)=><button/);
 assert.deepEqual([-50,0,249,250,500,999,1000,NaN].map(y=>heroSceneAtScroll(y,1000)),[0,0,0,1,2,3,3,0]);
 assert.equal(heroSceneAtScroll(100,0),0);
 assert.match(component,/HERO_SCENE_GROWTH-1\)\*progressFor\(index\)/);
 assert.match(component,/const zoom=reduced\?1:/);
 assert.match(css,/\.story \{[^}]*height:280svh/);
 assert.match(css,/prefers-reduced-motion:reduce\) \{\s*\.story \{ height:100svh/);
 const times=[0,HERO_PHONE_TIMELINE.item[1],HERO_PHONE_TIMELINE.add[1],HERO_PHONE_TIMELINE.cart[1],HERO_PHONE_TIMELINE.typing[1],HERO_PHONE_TIMELINE.order[1],66];
 const forwards=times.map(t=>heroDemoPhase("phone",t));
 const backwards=[...times].reverse().map(t=>heroDemoPhase("phone",t));
 assert.deepEqual(forwards,[0,1,2,3,4,5,5]);
 assert.deepEqual(backwards,[...forwards].reverse());
 assert.equal(heroDemoPhase("dining",31),5);
 assert.equal(heroDemoPhase("dining",20),3);
});
test("opening presents just three templates without wrapping, and reverses the same sequence",()=>{
 const values=Array.from({length:101},(_,index)=>heroTemplateAt(index/100));
 assert.deepEqual([...new Set(values)],[0,1,2]);
 assert.equal(values.filter((value,index)=>index>0&&value!==values[index-1]).length,2);
 assert.equal(heroTemplateAt(1),2);
 assert.deepEqual([1,.5,0].map(heroTemplateAt),[2,1,0]);
});
test("each phone click has a long lead-in with repeated scroll-driven ripples",()=>{
 for(const [start,click,end] of [HERO_PHONE_TIMELINE.item,HERO_PHONE_TIMELINE.add,HERO_PHONE_TIMELINE.cart,HERO_PHONE_TIMELINE.order]){
  assert.ok(click-start>=6);
  assert.ok(end>click);
  assert.equal(heroDemoPhase("phone",click-.001)+1,heroDemoPhase("phone",click));
 }
 assert.equal(heroPulseAt(-.01),0);
 assert.equal(heroPulseAt(1),0);
 for(const point of [0,1/3,2/3])assert.ok(heroPulseAt(point)>.99);
 for(const point of [.3,.63,.96])assert.ok(heroPulseAt(point)<.13);
});
test("phone digits fill individually and erase at the same reverse scroll positions",()=>{
 const [start,end]=HERO_PHONE_TIMELINE.typing;
 assert.equal(heroPhoneValue(start),"");
 assert.equal(heroPhoneValue(end),"01000000000");
 const values=Array.from({length:12},(_,index)=>heroPhoneValue(start+(end-start)*index/11));
 assert.deepEqual(values.map(value=>value.length),Array.from({length:12},(_,index)=>index));
 assert.deepEqual(values.map(value=>value.length).reverse(),Array.from({length:12},(_,index)=>heroPhoneValue(end-(end-start)*index/11).length));
});
test("sale zoom is stronger on desktop while preserving the approved compact camera",()=>{
 assert.equal(heroSaleZoom(0,1440),0);
 assert.equal(heroSaleZoom(40,1440),.8);
 assert.equal(heroSaleZoom(40,390),1);
 assert.equal(heroSaleZoom(40,820),1);
 assert.ok(heroSaleZoom(30,1440)<heroSaleZoom(36,1440));
 const duration=HERO_CHAPTER_DURATION_MS[1]/1000;
 const holdMs=(duration-HERO_COUNTER_TIMELINE.zoom[1])/duration*HERO_CHAPTER_PLAYBACK_MS[1];
 assert.ok(holdMs>=1500,"the enlarged countdown stays on screen for about one and a half seconds");
});

test("sale annotation begins after zoom and makes exactly three reversible waves",()=>{
 assert.ok(HERO_SALE_HIGHLIGHT.start>HERO_COUNTER_TIMELINE.zoom[1]);
 for(const time of [0,27,36,HERO_SALE_HIGHLIGHT.start-.001,HERO_SALE_HIGHLIGHT.end,46,NaN])assert.equal(heroSaleHighlightAt(time),null);
 const duration=HERO_SALE_HIGHLIGHT.end-HERO_SALE_HIGHLIGHT.start;
 for(let cycle=0;cycle<3;cycle++){
  const start=HERO_SALE_HIGHLIGHT.start+duration*cycle/3;
  const peak=heroSaleHighlightAt(start)!,fade=heroSaleHighlightAt(start+duration*.99/3)!;
  assert.ok(peak.spread<.001&&peak.opacity>.89);
  assert.ok(fade.spread>13&&fade.opacity<.02);
 }
 const forward=[37,39,41,43,45].map(heroSaleHighlightAt);
 assert.deepEqual([45,43,41,39,37].map(heroSaleHighlightAt),[...forward].reverse());
});

test("tablet browsing plays for over three seconds before sale enlargement starts",()=>{
 const duration=HERO_CHAPTER_DURATION_MS[1]/1000;
 const browseMs=(HERO_COUNTER_TIMELINE.focus[1]-HERO_COUNTER_TIMELINE.browse[0])/duration*HERO_CHAPTER_PLAYBACK_MS[1];
 assert.ok(browseMs>=3000);
 assert.ok(HERO_COUNTER_TIMELINE.zoom[0]>HERO_COUNTER_TIMELINE.focus[1]);
 assert.equal(heroSaleZoom(HERO_COUNTER_TIMELINE.focus[1],390),0);
 const middle=heroTween(HERO_COUNTER_TIMELINE.browse[0]+8,...HERO_COUNTER_TIMELINE.browse);
 assert.equal(middle,.5);
 assert.equal(heroTween(HERO_COUNTER_TIMELINE.browse[0],...HERO_COUNTER_TIMELINE.browse),0);
 assert.equal(heroTween(HERO_COUNTER_TIMELINE.browse[1],...HERO_COUNTER_TIMELINE.browse),1);
});

test("chapter segments fill completed scenes, seek the current one and rewind together",()=>{
 const at=(chapter:number,progress:number)=>[0,1,2,3].map(index=>heroSegmentProgressAt(index,chapter,progress));
 assert.deepEqual(at(0,0),[0,0,0,0]);
 assert.deepEqual(at(1,.6),[1,.6,0,0]);
 assert.deepEqual(at(3,.9),[1,1,1,.9]);
 assert.deepEqual(at(1,.2),[1,.2,0,0]);
 assert.deepEqual(at(0,.5),[.5,0,0,0]);
 assert.deepEqual(at(3,1),[1,1,1,1]);
 assert.deepEqual(at(1,2),[1,1,0,0]);
 assert.deepEqual(at(1,-1),[1,0,0,0]);
});

test("each scene plays once: its resting scroll is inside its own step and the hero ends the logo's hold on the top",()=>{
 for(let chapter=0;chapter<4;chapter++)for(const travel of [900,1296,1620.5])
  for(const drift of chapter?[-60,0,60]:[0,60])assert.equal(heroSceneAtScroll(travel*heroSceneScroll(chapter)+drift,travel),chapter);
 const hero=readFileSync(new URL("../components/marketing/HomeHeroMotion.tsx",import.meta.url),"utf8");
 assert.equal((hero.match(/releaseHomeStart\(\);/g)??[]).length,2);
 const css=readFileSync(new URL("../components/renewal/home/home.module.css",import.meta.url),"utf8");
 assert.match(css,/\.serviceArt img:not\(:first-child\) \{ animation:three /);
 assert.doesNotMatch(css,/\.serviceArt img \{ animation/);
});
