import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { fitMenuPreviewFrame, getPreviewOffset } from "./menu-preview-fit";
import { DISPLAY_TEMPLATE_KEYS } from "./display-template-keys";
import { getMenuPreviewFrame } from "./menu-preview-devices";

test("tablet and phone fit the canvas with preserved source ratios and a wide-screen ceiling", () => {
  for (const device of ["tablet", "mobile"] as const) for (const orientation of ["landscape", "portrait"] as const) {
    const frame=getMenuPreviewFrame(device,orientation), original={...frame};
    for (const [width,height] of [[288,600],[736,900],[1360,856],[2900,1300],[7000,4000]]) {
      const fit=fitMenuPreviewFrame({width,height,viewportWidth:width,device},frame);
      assert.ok(fit.displayWidth<=width+1e-6 && fit.displayHeight<=height+1e-6);
      assert.ok(Math.abs(fit.displayWidth/fit.displayHeight-fit.width/fit.height)<1e-6);
      assert.ok(fit.scale<=1.25);
      const pc=fitMenuPreviewFrame({width,height,viewportWidth:width,device:"pc"},getMenuPreviewFrame("pc","landscape"));
      assert.ok(Math.abs(fit.displayWidth-width)<1e-6 || Math.abs(fit.displayHeight-height)<1e-6 || fit.scale===1.25 || Math.abs(fit.scale-pc.scale)<1e-6);
      assert.deepEqual(frame,original);
    }
  }
});

test("PC shows the whole 1440 by 900 screen in a monitor in any desktop or tablet window", () => {
  const frame=getMenuPreviewFrame("pc","landscape");
  for (const [width,height] of [[768,1180],[1024,700],[1398,643],[1440,900],[3440,1440]]) {
    const fit=fitMenuPreviewFrame({width,height,viewportWidth:width,viewportHeight:height+80,device:"pc"},frame);
    assert.deepEqual([fit.width,fit.height,fit.stand],[1464,924,56]);
    assert.ok(fit.displayWidth<=width+1e-6 && fit.displayHeight<=height+1e-6);
    assert.ok(Math.abs(fit.displayWidth-width)<1e-6 || Math.abs(fit.displayHeight-height)<1e-6);
  }
});

test("a phone held sideways keeps the live PC menu at its own size", () => {
  const fit=fitMenuPreviewFrame({width:812,height:318,viewportWidth:812,viewportHeight:375,device:"pc"},getMenuPreviewFrame("pc","landscape"));
  assert.deepEqual(fit,{width:812,height:318,scale:1,displayWidth:812,displayHeight:318,stand:0});
});

test("the device steps aside from the options panel only within its free margin", () => {
  assert.equal(getPreviewOffset(1400,1400,350),0);
  assert.equal(getPreviewOffset(1400,1000,350),150);
  assert.equal(getPreviewOffset(1400,1200,350),100);
  assert.equal(getPreviewOffset(3400,2100,400),0);
});

test("PC on phones remains a borderless 1440 by 900 desktop overview", () => {
  for (const [width,height] of [[320,740],[390,844],[667,375]]) {
    const fit=fitMenuPreviewFrame({width,height,viewportWidth:width,device:"pc"},getMenuPreviewFrame("pc","landscape"));
    assert.equal(fit.width,1440); assert.equal(fit.height,900);
    assert.ok(fit.displayWidth<=width && fit.displayHeight<=height);
    assert.ok(Math.abs(fit.displayWidth/fit.displayHeight-1.6)<1e-6);
  }
});

test("unmeasured previews stay hidden and actual source dimensions are never mutated", () => {
  for(const device of ["pc","tablet","mobile"] as const) assert.equal(fitMenuPreviewFrame({width:0,height:0,viewportWidth:1440,device},getMenuPreviewFrame(device,"landscape")).scale,0);
});

test("a Display is a wall-mounted 16:9 TV without the PC stand", () => {
  const fit=fitMenuPreviewFrame({width:1400,height:700,viewportWidth:1440,viewportHeight:800,device:"pc",wallMounted:true},getMenuPreviewFrame("pc","landscape","display_bakery_a"));
  assert.deepEqual([fit.width,fit.height,fit.stand],[1952,1112,0]);
  assert.ok(Math.abs(fit.displayWidth-1400)<1e-6 || Math.abs(fit.displayHeight-700)<1e-6);
});

test("in one window the PC looks larger than the tablet and the tablet larger than the phone", () => {
  for (const [width,height] of [[744,953],[993,679],[1396,624],[1940,889],[3376,1177]]) {
    const size=(device:"pc"|"tablet"|"mobile")=>{const fit=fitMenuPreviewFrame({width,height,viewportWidth:width+44,viewportHeight:height+102,device},getMenuPreviewFrame(device,"landscape"));return [fit.width*fit.scale,fit.height*fit.scale];};
    const pc=size("pc"), tablet=size("tablet"), phone=size("mobile");
    assert.ok(pc[0]>tablet[0] && pc[1]>tablet[1]);
    assert.ok(tablet[0]>phone[0]);
  }
});

test("every Display template is wall-mounted in the preview, not only the first one", () => {
  const source=readFileSync("components/menu/MenuPreviewDeviceFrame.tsx","utf8");
  assert.match(source,/wallMounted: isDisplayMenuTemplate\(templateKey\)/);
  assert.doesNotMatch(source,/"display_menu_a"/);
});

test("every Display previews at the TV ratio while Basic and Dining keep the PC screen", () => {
  for (const key of DISPLAY_TEMPLATE_KEYS) {
    const frame=getMenuPreviewFrame("pc","landscape",key);
    assert.deepEqual([frame.width,frame.height],[1920,1080]);
  }
  const pc=getMenuPreviewFrame("pc","landscape","dining_wild_crust_a");
  assert.deepEqual([pc.width,pc.height],[1440,900]);
});
