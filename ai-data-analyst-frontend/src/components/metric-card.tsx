import { LucideIcon, TrendingUp } from "lucide-react";
import styles from "./metric-card.module.css";
export function MetricCard({ label, value, note, icon: Icon, color = "purple" }: { label: string; value: string; note: string; icon: LucideIcon; color?: string }) {
  return <div className={styles.metric}><div className={styles.top}><span>{label}</span><div className={`${styles.icon} ${styles[color]}`}><Icon size={17}/></div></div><div className={styles.value}>{value}</div><div className={styles.note}><TrendingUp size={12}/>{note}</div></div>;
}
