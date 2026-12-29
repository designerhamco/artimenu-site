"use client";

import type { Ref } from "react";
import { INCLUDED_SCENE, OPERATIONS_INCLUDED } from "@/lib/operations-page";
import { useScene } from "../basic/useScene";
import { Tick } from "./parts";
import styles from "./operations.module.css";

export default function Included() {
  const { ref, step } = useScene(INCLUDED_SCENE);
  return <ul ref={ref as Ref<HTMLUListElement>} className={styles.included}>{OPERATIONS_INCLUDED.map((name, index) => <li key={name} data-on={index < step.typed! || undefined}>{name}<Tick size={22} /></li>)}</ul>;
}
