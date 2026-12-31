import { HERO_COUNTER_TIMELINE, HERO_PHONE_TIMELINE, heroTween } from './hero-cafe-motion';

/** Decide before mounting a native preview, including short touch-phone landscape. */
export const HERO_MOBILE_MEDIA = '(max-width: 767px), (pointer: coarse) and (max-height: 600px)';
export const HERO_MOBILE_ASSETS = '/assets/hero-mobile-v1/';
export const HERO_COUNTER_CAPTURE = {
  width:1280,height:800,identityWidth:345,
  menu:{left:345,top:34,width:902,height:733,contentHeight:885},
  sale:{left:968,top:141,width:96,height:18},
} as const;
/** 2026-12-17: captures are stored at 2x pixel density; every number here stays in CSS pixels. */
export const HERO_PHONE_CAPTURE = {width:390,height:900,contentHeight:3349,tileHeight:900,item:{top:405,height:495}} as const;

export function mobileCounterAt(t:number) {
  // 2026-12-17: the three identity slides change slowly while the menu scrolls (5–21), not before it.
  const second=heroTween(t,7,10),third=heroTween(t,14,17);
  const maximum=HERO_COUNTER_CAPTURE.menu.contentHeight-HERO_COUNTER_CAPTURE.menu.height;
  const offset=maximum*heroTween(t,...HERO_COUNTER_TIMELINE.browse)*(1-heroTween(t,...HERO_COUNTER_TIMELINE.focus));
  return {slides:[1-second,second*(1-third),third],offset,scrolling:t>=5&&t<27};
}
export function mobileDiningAt(t:number) {
  const first=heroTween(t,4,6),second=heroTween(t,9,11);
  return {pages:[1-first,first*(1-second),second],turn:t>=9&&t<11?second:t>=4&&t<6?first:1,
    modal:heroTween(t,18,20),dialog:t>=31?'sent':t>=25?'wine':'call'} as const;
}
export function mobilePhoneAt(t:number) {
  const offset=(HERO_PHONE_CAPTURE.contentHeight-HERO_PHONE_CAPTURE.height)*heroTween(t,...HERO_PHONE_TIMELINE.browse);
  const item=heroTween(t,28,29)*(1-heroTween(t,35,36));
  const toast=heroTween(t,35,35.5)*(1-heroTween(t,39,40));
  const cart=heroTween(t,42,43),history=heroTween(t,60,62);
  return {offset,item,toast,cart,history,added:t>=35,scrolling:t>=9&&t<20};
}

/** Every picture a scene's screens need; fetched ahead so a scene never opens with an empty screen (2026-12-31). */
export const HERO_SCENE_STILLS: readonly (readonly string[])[] = [
  [],
  ['counter-identity-1','counter-identity-2','counter-identity-3','counter-menu'],
  ['dining-cover','dining-page-1','dining-page-2','dining-call','dining-wine','dining-sent'],
  ['phone-menu-0','phone-menu-1','phone-menu-2','phone-menu-3','phone-order-0','phone-order-1','phone-item','phone-toast','phone-cart','phone-history'],
];
