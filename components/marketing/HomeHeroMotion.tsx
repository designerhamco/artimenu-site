/* eslint-disable @next/next/no-img-element -- Authored screen composites use pixel-exact geometry and pre-encoded local WebP assets. */
"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { HERO_CAFE_CHAPTERS, HERO_CAFE_PHOTOS, HERO_CAFE_SCREENS, HERO_CHAPTER_DURATION_MS, HERO_CHAPTER_PLAYBACK_MS, HERO_TEMPLATE_SCREENS, HERO_COUNTER_TIMELINE, HERO_PHONE_TIMELINE, HERO_PLAYBACK_MS, heroTween, heroPlaybackAt, heroPlaybackStartMs, heroSceneAtScroll, heroSceneScroll, heroSegmentProgressAt, heroSaleZoom, heroSaleHighlightAt, heroScreenMatrix, heroScaleQuad, heroTemplateAt, heroPulseAt, type HeroQuad, type HeroScreenRect } from "@/lib/hero-cafe-motion";
import styles from "./HomeHeroMotion.module.css";
import HeroMobileMenu from "./HeroMobileMenu";
import HeroSaleHighlight from "./HeroSaleHighlight";
import { HOME_START_EVENT, releaseHomeStart } from "@/lib/service-home-scroll";
import { HERO_MOBILE_MEDIA, HERO_MOBILE_ASSETS, HERO_SCENE_STILLS } from "@/lib/hero-mobile-stills";
import { HERO_COMPOSITIONS, HERO_DEVICE_CENTERS, HERO_RESPONSIVE_COMPOSITIONS, HERO_SCENE_GROWTH, HERO_STACKED_PHOTOS, heroDeviceCamera, heroStackedPhoto } from "@/lib/hero-background-layout";

const ASSETS = "/assets/hero-cafe-v1/";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** Phones and portrait screens put the device on top and the copy below (canvas HeroLeftMobile). */
const HERO_STACKED_MEDIA = "(max-width: 767px), (orientation: portrait)";
/** The headline's changing word, one per scene. */
export const HERO_SCENE_WORDS = ["천장 TV", "카운터", "테이블", "손님 휴대폰"] as const;

function subscribeToReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(REDUCED_MOTION_QUERY);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

// Keep the server and first hydration render in sync. CSS honors the preference before hydration.
function getServerReducedMotion() {
  return false;
}

/** `shrink` lays the same screen out smaller (phones); the matrix stretches it back onto the photo. */
function Screen({ quad, width=1280, height=800, children, phone=false, shrink=1 }: { quad: HeroQuad; width?: number; height?: number; children: ReactNode; phone?: boolean; shrink?: number }) {
  const w=width/shrink,h=height/shrink;
  return <div className={styles.screen} data-hero-screen style={{width:w,height:h,transform:heroScreenMatrix(quad,w,h),borderRadius:phone?0:8/shrink}}>{shrink===1?children:<div style={{width,height,zoom:1/shrink}}>{children}</div>}</div>;
}
function CapturedScreen({ selected }: { selected: number }) {
  return <AnimatePresence initial={false}><motion.img key={selected} data-hero-capture src={`${ASSETS}screen-${HERO_TEMPLATE_SCREENS[selected]}.webp`} width={1280} height={800} alt="" draggable={false} className={styles.captured} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.6,ease:"easeOut"}}/></AnimatePresence>;
}

/** The mask covers only the screen it cuts, not the whole photo: a masked box costs memory for its full size. */
function maskBox(quad: HeroQuad, flat: boolean, shrink: number) {
  const xs=quad.map(point=>point[0]),ys=quad.map(point=>point[1]),left=Math.floor(Math.min(...xs))-8,top=Math.floor(Math.min(...ys))-8;
  const width=Math.ceil(Math.max(...xs))+8-left,height=Math.ceil(Math.max(...ys))+8-top,px=(value:number)=>`${value/shrink}px`;
  return {left:px(left),top:px(top),width:px(width),height:px(height),maskSize:flat?`${px(1536)} ${px(1024)}`:`${px(4608)} ${px(1536)}`,maskPosition:`${px((flat?0:-1536)-left)} ${px((flat?0:-256)-top)}`,"--mask-x":px(-left),"--mask-y":px(-top)} as CSSProperties;
}

export default function HomeHeroMotion() {
  const root=useRef<HTMLElement>(null), stage=useRef<HTMLDivElement>(null), firstPhoto=useRef<HTMLImageElement>(null);
  const reduced=useSyncExternalStore(subscribeToReducedMotion,getReducedMotion,getServerReducedMotion);
  const [inView,setInView]=useState(false);
  const [detailFocus,setDetailFocus]=useState<readonly [number,number]>([1220,370]), [elapsed,setElapsed]=useState(0), [visible,setVisible]=useState(true), [loaded,setLoaded]=useState(false), [size,setSize]=useState({width:1536,height:1024,contentLeft:40,contentWidth:1456});
  const [restart,setRestart]=useState({revision:0,atStart:false});
  const [saleTarget,setSaleTarget]=useState<HeroScreenRect|null>(null);
  // Phones get the flat pre-composited photo; unknown/server renders show only the active scene.
  const [flat,setFlat]=useState<boolean|null>(null), [stacked,setStacked]=useState(false);
  const [preparedChapters, setPreparedChapters] = useState<readonly number[]>([0]);
  // 2026-12-29: plays once by itself (the last scene stays finished) and also follows the scroll — one scroll step is one scene, and a finished scene moves the page on.
  const playing=loaded&&inView&&visible&&!reduced&&flat!==null;
  const {chapter,fraction:localProgress}=heroPlaybackAt(elapsed);
  const selected=heroTemplateAt(localProgress);
  const phoneTime=localProgress*HERO_CHAPTER_DURATION_MS[3]/1000;
  const qrProgress=(phoneTime-HERO_PHONE_TIMELINE.qr[0])/(HERO_PHONE_TIMELINE.qr[1]-HERO_PHONE_TIMELINE.qr[0]);
  const onDetail=useCallback((point:readonly [number,number])=>setDetailFocus(current=>Math.abs(current[0]-point[0])+Math.abs(current[1]-point[1])<.2?current:point),[]);
  const onSaleTarget=useCallback((next:HeroScreenRect|null)=>setSaleTarget(current=>{
    if(current&&next&&(["left","top","width","height"] as const).every(key=>Math.abs(current[key]-next[key])<.0001))return current;
    return next;
  }),[]);
  useEffect(()=>{
    let active=true;
    void firstPhoto.current?.decode().then(()=>{if(active)setLoaded(true);}).catch(()=>{});
    return()=>{active=false;};
  },[]);
  // Fetch every later scene's screen pictures in order once the first photo is in; a scene waits for its own (2026-12-31).
  const ready=useRef<boolean[]>([true]), waited=useRef(0);
  useEffect(()=>{
    if(!loaded)return;
    let active=true;
    void (async()=>{
      for(let index=1;index<HERO_SCENE_STILLS.length&&active;index++){
        await Promise.all(HERO_SCENE_STILLS[index].map(name=>{const image=new Image();image.src=`${HERO_MOBILE_ASSETS}${name}.webp`;return new Promise<void>(done=>{image.onload=image.onerror=()=>done();});}));
        ready.current[index]=true;
      }
    })();
    return()=>{active=false;};
  },[loaded]);
  // Phones and portrait screens hold two scenes at most and none once the hero is well past: four scenes of photos and screens
  // kept 600MB alive below, and a fast swipe through the page made iPhones close it (2026-12-31).
  const [far,setFar]=useState(false),[settled,setSettled]=useState(0);
  useEffect(()=>{
    const observer=new IntersectionObserver(entries=>setFar(!entries[entries.length-1].isIntersecting),{rootMargin:"60% 0px"});
    if(root.current)observer.observe(root.current);
    return()=>observer.disconnect();
  },[]);
  const clock=useRef(0), touching=useRef(false), lastScroll=useRef(0);
  const seek=useCallback((ms:number)=>{clock.current=Math.min(HERO_PLAYBACK_MS-1,Math.max(0,ms));setElapsed(clock.current);},[]);
  const sceneTop=useCallback((index:number)=>{
    const box=root.current!.getBoundingClientRect(),travel=box.height-stage.current!.getBoundingClientRect().height;
    return Math.ceil(window.scrollY+box.top+travel*heroSceneScroll(index));
  },[]);
  const showScene=(index:number)=>{releaseHomeStart();seek(heroPlaybackStartMs(index));if(!reduced)window.scrollTo({top:sceneTop(index),behavior:"instant"});};
  useEffect(()=>{
    if(reduced)return;
    const follow=()=>{
      const box=root.current?.getBoundingClientRect();if(!box||!stage.current)return;
      lastScroll.current=performance.now();
      const next=heroSceneAtScroll(-box.top,box.height-stage.current.getBoundingClientRect().height);
      if(next!==heroPlaybackAt(clock.current).chapter)seek(heroPlaybackStartMs(next));
    };
    const hold=()=>{touching.current=true;},release=()=>{touching.current=false;};
    follow();lastScroll.current=0;
    window.addEventListener("scroll",follow,{passive:true});
    window.addEventListener("touchstart",hold,{passive:true});window.addEventListener("touchend",release);window.addEventListener("touchcancel",release);
    return()=>{window.removeEventListener("scroll",follow);window.removeEventListener("touchstart",hold);window.removeEventListener("touchend",release);window.removeEventListener("touchcancel",release);};
  },[reduced,seek]);
  useEffect(()=>{
    if(!playing)return;
    let last=performance.now(),frame=0;
    const tick=(now:number)=>{
      frame=requestAnimationFrame(tick);
      // A long frame (or a throttled tab) never skips more than 100ms of the story.
      const step=Math.min(100,Math.max(0,now-last));last=now;
      const from=heroPlaybackAt(clock.current).chapter,next=clock.current+step;
      if(from===HERO_CAFE_CHAPTERS.length-1||next<heroPlaybackStartMs(from+1)){if(clock.current<HERO_PLAYBACK_MS-1)seek(next);return;}
      // A slow connection holds the finished scene (8 seconds at most) instead of opening an empty one.
      const photo=root.current?.querySelector<HTMLImageElement>(`[data-hero-composition="${HERO_CAFE_CHAPTERS[from+1].image}"]`);
      if(!(ready.current[from+1]&&photo?.complete)&&(waited.current+=step)<8000){seek(heroPlaybackStartMs(from+1)-1);return;}
      waited.current=0;
      // The person's own scrolling always wins; the last scene stays until they move on.
      if(touching.current||now-lastScroll.current<250){seek(heroPlaybackStartMs(from+1)-1);return;}
      seek(heroPlaybackStartMs(from+1));releaseHomeStart();
      window.scrollTo({top:sceneTop(from+1),behavior:"instant"});
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[playing,seek,sceneTop]);
  // Request the next scene's photo as soon as the current one shows, and keep prepared planes mounted for fades.
  // Adjusted while rendering (guarded), so no extra effect pass is needed.
  const missingChapters=[chapter,...(loaded?[(chapter+1)%HERO_CAFE_CHAPTERS.length]:[])].filter(index=>!preparedChapters.includes(index));
  if(missingChapters.length)setPreparedChapters([...preparedChapters,...missingChapters]);
  // The one-second fade is over by the scene's own clock, or at once when the hero is away: coming back must not open dark.
  if(settled!==chapter&&(far||localProgress*HERO_CHAPTER_PLAYBACK_MS[chapter]>1100))setSettled(chapter);
  // While a scene fades in, the one it came from stays; once settled, the next one waits behind it.
  const light=stacked||flat===true,held=(index:number)=>!light||(!far&&(index===chapter||index===(settled===chapter?chapter+1:settled)));
  if(chapter!==0&&restart.atStart)setRestart({...restart,atStart:false});
  useEffect(()=>{
    const update=()=>{
      if(!stage.current)return;
      // The copy box is the site content box (max 1600px plus the shared gutters).
      const copy=root.current?.querySelector<HTMLElement>("[data-hero-copy]"),style=copy?getComputedStyle(copy):null;
      const left=(copy?.offsetLeft??0)+(style?parseFloat(style.paddingLeft)||0:0),inner=copy?copy.clientWidth-(parseFloat(style!.paddingLeft)||0)-(parseFloat(style!.paddingRight)||0):stage.current.clientWidth;
      setSize({width:stage.current.clientWidth,height:stage.current.clientHeight,contentLeft:left,contentWidth:inner});
    };
    let scheduled=0;const schedule=()=>{if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;update();});};
    // An explicit logo click restarts the story before its previous scene can fade out.
    const restartScene=()=>{
      seek(0);
      setRestart(current=>({revision:current.revision+1,atStart:true}));
    };
    const observer=new ResizeObserver(schedule);if(stage.current)observer.observe(stage.current);
    const copy=root.current?.querySelector("[data-hero-copy]");if(copy)observer.observe(copy);
    window.addEventListener(HOME_START_EVENT,restartScene);
    window.addEventListener("resize",schedule);update();
    return()=>{cancelAnimationFrame(scheduled);observer.disconnect();window.removeEventListener("resize",schedule);window.removeEventListener(HOME_START_EVENT,restartScene);};
  },[seek]);
  // Measure the stage itself: an observer's first report can arrive before layout and never repeat.
  useEffect(()=>{
    const element=stage.current;if(!element)return;
    const check=()=>{const rect=element.getBoundingClientRect();setInView(Math.min(rect.bottom,innerHeight)-Math.max(rect.top,0)>=rect.height*.15);};
    const observer=new IntersectionObserver(check,{threshold:[0,.15,.5,1]});observer.observe(element);
    const frame=requestAnimationFrame(check);window.addEventListener("resize",check);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener("resize",check);};
  },[]);
  useEffect(()=>{const update=()=>setVisible(!document.hidden);update();document.addEventListener("visibilitychange",update);return()=>document.removeEventListener("visibilitychange",update);},[]);
  useEffect(()=>{
    const media=window.matchMedia(HERO_MOBILE_MEDIA),layout=window.matchMedia(HERO_STACKED_MEDIA);
    const update=()=>{setFlat(media.matches);setStacked(layout.matches);};
    update();media.addEventListener("change",update);layout.addEventListener("change",update);
    return()=>{media.removeEventListener("change",update);layout.removeEventListener("change",update);};
  },[]);
  // The scene before the current one keeps its finished state while it fades out.
  const progressFor=(index:number)=>index===chapter?localProgress:index===(chapter+HERO_CAFE_CHAPTERS.length-1)%HERO_CAFE_CHAPTERS.length?1:0;
  const cameraFor=(index:number)=>{
    const item=HERO_CAFE_CHAPTERS[index],t=progressFor(index)*HERO_CHAPTER_DURATION_MS[index]/1000;
    const detailZoom=!reduced&&index===1?heroTween(t,...HERO_COUNTER_TIMELINE.zoom):0;
    const phoneZoom=!reduced&&index===3?heroTween(t,...HERO_PHONE_TIMELINE.camera):0;
    const start=HERO_DEVICE_CENTERS[item.image];
    const baseFocus=item.image==="phone"?[start[0]+(970-start[0])*phoneZoom,start[1]+(490-start[1])*phoneZoom]:start;
    const focus=[baseFocus[0]+(detailFocus[0]-baseFocus[0])*detailZoom,baseFocus[1]+(detailFocus[1]-baseFocus[1])*detailZoom];
    // 2026-12-18: each scene grows slowly to 1.07 while it plays; reduced motion keeps it still.
    const zoom=reduced?1:(1+(HERO_SCENE_GROWTH-1)*progressFor(index))*(index===3?1+phoneZoom*.16:1)*(1+(index===1?heroSaleZoom(t,size.width):0));
    return heroDeviceCamera({...size,stacked},item.image,focus,zoom);
  };
  // Phones lay the scene out at half size and scale it up by as much, so its layers are a quarter of the pixels (2027-01-01).
  const shrink=flat?2:1,place=(quad:HeroQuad)=>quad.map(([x,y])=>[x/shrink,y/shrink]) as unknown as HeroQuad;
  return <section ref={root} className={styles.story} data-hero-motion data-chapter={chapter} data-presentation={flat===null?"pending":flat?"stills":"photo"} data-autoplay={playing} data-template={selected} data-progress={localProgress.toFixed(3)} data-layout={stacked?"stacked":"side"} data-image-ready={loaded} data-in-view={inView} data-reduced={reduced} aria-label="매장에서 만나는 아티메뉴" style={{"--hero-content-left":`${size.contentLeft}px`,"--hero-content-width":`${size.contentWidth}px`} as CSSProperties}>
    <div ref={stage} className={styles.stage} data-rendering={(inView || elapsed === 0) && visible}>
      <div key={restart.revision} className={styles.scene} aria-hidden="true" inert>
        {HERO_CAFE_CHAPTERS.map(({ image }, index) => {
          const active = index === chapter;
          if (flat === null ? !active : !preparedChapters.includes(index) || !held(index)) return null;
          const camera = cameraFor(index);
          return <motion.div key={image} className={styles.plane} initial={light&&active&&settled===index+1?{opacity:0}:false} animate={{opacity:active?1:0}} transition={{duration:reduced?0:1,ease:"easeInOut"}} style={{zIndex:active?1:0}} data-hero-plane={image} data-active={active}>
            <img src={flat?`${HERO_MOBILE_ASSETS}ambient.webp`:`${ASSETS}${HERO_CAFE_PHOTOS.venue}`} className={styles.ambient} data-hero-ambient alt=""/>
            <div className={styles.framing} data-hero-framing>
            <motion.div className={styles.canvas} data-hero-canvas style={{width:1536/shrink,height:1024/shrink}} animate={{...camera,scale:camera.scale*shrink}} transition={{duration:reduced?0:.18,ease:[.22,1,.36,1]}}>
              <picture>
                <source media={HERO_STACKED_MEDIA} srcSet={heroStackedPhoto(image)} data-hero-edge-source="stacked"/>
                <source media={HERO_MOBILE_MEDIA} srcSet={`${HERO_MOBILE_ASSETS}${image}-background.webp`} data-hero-edge-source="mobile-flat"/>
                {HERO_RESPONSIVE_COMPOSITIONS.map(source=><source key={source.profile} media={source.media} srcSet={source.sources[image]} data-hero-edge-source={source.profile}/>)}
                <img ref={image==="venue"?firstPhoto:undefined} src={HERO_COMPOSITIONS[image]} className={styles.composition} data-hero-composition={image} width={4608} height={1536} alt="" style={{"--px":`${HERO_STACKED_PHOTOS[image].x/shrink}px`,"--py":`${HERO_STACKED_PHOTOS[image].y/shrink}px`,"--pw":`${HERO_STACKED_PHOTOS[image].width/shrink}px`,"--ph":`${HERO_STACKED_PHOTOS[image].height/shrink}px`} as CSSProperties} fetchPriority={active?"high":"low"} onLoad={()=>{if(image==="venue")setLoaded(true);}}/>
              </picture>
              {image==="venue"?<>{HERO_CAFE_SCREENS.televisions.map((quad,i)=><Screen key={i} quad={place(quad)} shrink={flat?3:1}><CapturedScreen selected={selected}/></Screen>)}<Screen quad={place(HERO_CAFE_SCREENS.venueTablet)} shrink={flat?3:1}><CapturedScreen selected={selected}/></Screen></>:null}
              {image!=="venue"?<div className={styles.screenMask} style={{...maskBox(HERO_CAFE_SCREENS[image],flat===true,shrink),maskImage:flat?`url(${HERO_MOBILE_ASSETS}${image}-mask.png)`:`url(/assets/hero-cafe-v7/${image}-screen-mask.png)`}} data-hero-ui-mask={image} data-flat-mask={flat===true}><div className={styles.screenOrigin}>
                <Screen quad={place(HERO_CAFE_SCREENS[image])} shrink={flat?(image==="phone"?1.5:2):1} width={image==="phone"?390:image==="dining"?820:1280} height={image==="phone"?900:image==="dining"?512:800} phone={image==="phone"}>
                  <HeroMobileMenu kind={image} seconds={progressFor(index)*HERO_CHAPTER_DURATION_MS[index]/1000} reduced={reduced} onDetail={image==="counter"&&active?onDetail:undefined} onSaleTarget={image==="counter"&&active?onSaleTarget:undefined}/>
                </Screen>
              </div></div>:null}
              {image==="phone"&&chapter===3?<span className={styles.qrPulse} data-hero-qr-cue aria-hidden="true" style={{transform:heroScreenMatrix(place(heroScaleQuad(HERO_CAFE_SCREENS.qrCode,1.4)),156,80),opacity:qrProgress>=0&&qrProgress<1?.2+.8*heroPulseAt(qrProgress):0}}/>:null}
            </motion.div>
            </div>
          </motion.div>;
        })}

      </div>
      <div className={styles.shade} aria-hidden="true"/>
      <div className={styles.headerShade} aria-hidden="true"/>
      <HeroSaleHighlight stage={stage} target={saleTarget} minimumScale={cameraFor(1).scale*.995} pulse={chapter===1&&inView&&visible&&!reduced?heroSaleHighlightAt(localProgress*HERO_CHAPTER_DURATION_MS[1]/1000):null}/>
      {/* Keep native touch scrolling on the home document, above transformed preview frames. */}
      <div className={styles.gestureSurface} data-hero-gesture-surface aria-hidden="true"/>
      <div className={`site-marketing-container ${styles.sceneCopy}`} data-hero-copy>
        <div className={styles.copy}>
          <h1 className={`type-display ${styles.title}`}>
            <span className="sr-only">메뉴판 하나로 천장 TV, 카운터, 테이블, 손님 휴대폰까지</span>
            <span aria-hidden="true">메뉴판 하나로<br/><span className={styles.wordSlot}><motion.span key={`${restart.revision}-${chapter}`} className={styles.word} data-hero-word initial={reduced||restart.atStart||elapsed===0?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.6,ease:[.2,.7,.2,1]}}>{HERO_SCENE_WORDS[chapter]}</motion.span></span>까지</span>
          </h1>
          <div className={styles.actions}>
            <Link href="/templates" className={styles.primary} data-hero-start>30일 무료로 시작</Link>
            <Link href="/templates" className={styles.secondary} data-hero-templates>템플릿 둘러보기</Link>
          </div>
        </div>
      </div>
      <div className={styles.bars} role="group" aria-label="장면 고르기" data-hero-bars>
        {HERO_SCENE_WORDS.map((word,index)=><button key={word} type="button" aria-label={word} aria-current={index===chapter||undefined} onClick={()=>showScene(index)}><span style={{transform:`scaleX(${reduced?Number(index<=chapter):heroSegmentProgressAt(index,chapter,localProgress)})`}}/></button>)}
      </div>
    </div>
  </section>;
}
