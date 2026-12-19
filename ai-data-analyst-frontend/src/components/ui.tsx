import { ReactNode } from "react";
import styles from "./ui.module.css";

export function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className={styles.pageTitle}><div>{eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div>{action}</div>}</div>;
}
export function Card({ title, subtitle, action, children, className = "" }: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`${styles.card} ${className}`}><div className={styles.cardHead}>{(title || subtitle) && <div>{title && <h3>{title}</h3>}{subtitle && <p>{subtitle}</p>}</div>}{action}</div>{children}</section>;
}
export function Button({ children, onClick, variant = "primary", disabled = false, type = "button" }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "ghost"; disabled?: boolean; type?: "button" | "submit" }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`${styles.button} ${styles[variant]}`}>{children}</button>;
}
export function Status({ children, tone = "neutral" }: { children: ReactNode; tone?: "success" | "warning" | "danger" | "neutral" }) {
  return <span className={`${styles.status} ${styles[tone]}`}><i/>{children}</span>;
}
export function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className={styles.empty}><div className={styles.emptyIcon}>✦</div><strong>{title}</strong><span>{detail}</span></div>;
}
