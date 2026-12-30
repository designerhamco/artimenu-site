"use client";

import type { Ref } from "react";
import { DISPLAY_KINDS, DISPLAY_PAGES, PAGES_SCENE, VIDEO_SCENE } from "@/lib/display-page";
import { useScene } from "../basic/useScene";
import { Strength } from "../dining/DiningStrengths";
import dining from "../dining/dining.module.css";
import Tv from "./Tv";
import styles from "./display.module.css";

const VIDEO_PICTURES = ["screen-menu", "video"] as const;

function Video() {
  const scene = useScene(VIDEO_SCENE), { k, typed = 0 } = scene.step, playing = k === "video";
  return (
    <Strength title="사진과 영상" lines={["신메뉴 사진과 영상을 올리면", "TV에 크게 나와요."]} art={scene.ref as Ref<HTMLDivElement>}>
      <Tv hung className={styles.big} pictures={VIDEO_PICTURES} now={playing ? 1 : 0} />
      <div className={`${dining.paper} ${styles.upload}`}>
        <p>여름 신메뉴.mp4<span>{playing ? "재생 중" : `${typed}%`}</span></p>
        <div><i style={{ transform: `scaleX(${typed / 100})` }} /></div>
      </div>
    </Strength>
  );
}

function Kinds() {
  return (
    <Strength title="TV마다 다른 화면" lines={["메뉴, 사진, 영상을", "TV마다 따로 띄워요."]}>
      <ul className={styles.kinds}>{DISPLAY_KINDS.map(([name, picture]) => <li key={name}><Tv pictures={[picture]} />{name}</li>)}</ul>
    </Strength>
  );
}

function Pages() {
  const scene = useScene(PAGES_SCENE), on = Number(scene.step.k);
  return (
    <Strength title="TV 8대까지" lines={["메뉴판 하나에 8페이지까지 넣어", "모두 다른 화면을 띄워요."]} art={scene.ref as Ref<HTMLDivElement>}>
      <ul className={styles.wall}>{DISPLAY_PAGES.map((picture, index) => <li key={picture} data-on={index < on || undefined}><Tv hung={index < 4} pictures={[picture]} now={index < on ? 0 : -1} />{index + 1}</li>)}</ul>
    </Strength>
  );
}

export default function DisplayStrengths() {
  return <ul className={dining.strengths}><Video /><Kinds /><Pages /></ul>;
}
