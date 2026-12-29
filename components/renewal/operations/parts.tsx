import styles from "./operations.module.css";

/* Small drawn parts of the store screens, shared by the day line and the kitchen cards. */

export const Tick = ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const Flag = ({ on = false }: { on?: boolean }) => <i className={styles.flag} data-on={on || undefined}><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1h1.5v1H13l-1.6 3.5L13 9H4.5v6H3z" /></svg></i>;
/** Three cooks: 이준호, 박서연, 김. A dashed + until the name is on. */
export const Cook = ({ name, on = true }: { name: "이" | "박" | "김"; on?: boolean }) => <i className={styles.cook} data-cook={name} data-on={on || undefined}>{name}</i>;
