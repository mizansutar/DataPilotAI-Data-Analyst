"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Bot, Database, Files, RefreshCw, Workflow, Clock3 } from "lucide-react";
import { PageTitle, Card, Status } from "@/components/ui";
import { MetricCard } from "@/components/metric-card";
import { api, asArray } from "@/lib/api";
import type { HistoryItem } from "@/lib/types";
import styles from "./dashboard.module.css";

export default function Dashboard() {
  const [health, setHealth] = useState<"checking"|"online"|"offline">("checking");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  async function load() {
    setRefreshing(true);
    try { await api.health(); setHealth("online"); } catch { setHealth("offline"); }
    try { setHistory(asArray<HistoryItem>(await api.history())); } catch { setHistory([]); }
    try { setFiles(asArray(await api.files())); } catch { setFiles([]); }
    setRefreshing(false);
  }
  useEffect(() => { load(); }, []);
  const etlCount = history.filter(h => /etl/i.test(`${h.type} ${h.agent}`)).length;
  const queryCount = history.filter(h => /sql/i.test(`${h.type} ${h.agent}`)).length;
  return <>
    <PageTitle eyebrow="WORKSPACE OVERVIEW" title="Good to have you here." description="Your AI-powered data analysis workspace at a glance."
      action={<button className={styles.refresh} onClick={load} disabled={refreshing}><RefreshCw size={14} className={refreshing ? styles.spin : ""}/> Refresh data</button>}/>
    <div className={styles.hero}><div><div className={styles.heroTag}><span/> AI ANALYTICS WORKSPACE</div><h2>Turn raw data into<br/><em>clear decisions.</em></h2><p>Ask questions, explore your database, and automate data preparation with your AI agents.</p><Link href="/assistant" className={styles.heroButton}>Start analysing <ArrowUpRight size={15}/></Link></div><div className={styles.heroArt}><div className={styles.orbitOne}/><div className={styles.orbitTwo}/><div className={styles.core}><Bot size={34}/></div><div className={styles.floatOne}><Database size={17}/></div><div className={styles.floatTwo}><Workflow size={17}/></div><div className={styles.floatThree}><Activity size={17}/></div></div></div>
    <div className={styles.metrics}>
      <MetricCard label="Available files" value={String(files.length)} note="Files in workspace" icon={Files} color="purple"/>
      <MetricCard label="SQL executions" value={String(queryCount)} note="From execution history" icon={Database} color="blue"/>
      <MetricCard label="ETL executions" value={String(etlCount)} note="From execution history" icon={Workflow} color="green"/>
      <MetricCard label="Recorded activities" value={String(history.length)} note="Stored execution records" icon={Activity} color="orange"/>
    </div>
    <div className={styles.lower}>
      <Card title="Recent activity" subtitle="Latest recorded agent executions" action={<Link href="/history" className={styles.textLink}>View history <ArrowUpRight size={13}/></Link>}>
        {history.length ? <div className={styles.activityList}>{history.slice(0,5).map((h,i)=><div className={styles.activity} key={String(h.id ?? i)}><div className={styles.activityIcon}>{/etl/i.test(`${h.type} ${h.agent}`)?<Workflow size={15}/>:<Database size={15}/>}</div><div className={styles.activityMain}><strong>{h.user_input || h.question || h.message || h.type || "Agent execution"}</strong><span>{h.created_at || h.timestamp || "Recorded execution"}</span></div><Status tone={/error|fail/i.test(h.status||"")?"danger":"success"}>{h.status || "Recorded"}</Status></div>)}</div> : <div className={styles.emptyState}><Clock3 size={22}/><strong>No activity yet</strong><span>Your agent executions will appear here.</span></div>}
      </Card>
      <Card title="System status" subtitle="Local service connectivity">
        <div className={styles.systemRow}><div><span className={styles.systemDot}/><strong>FastAPI backend</strong></div><Status tone={health==="online"?"success":health==="offline"?"danger":"warning"}>{health==="online"?"Connected":health==="offline"?"Offline":"Checking"}</Status></div>
        <div className={styles.systemHint}>{health==="online"?"Backend health endpoint responded successfully.":health==="offline"?"Start FastAPI at the configured API URL to enable agent features.":"Checking backend availability..."}</div>
        <div className={styles.systemRow}><div><span className={styles.systemDotMuted}/><strong>PostgreSQL / Gemini</strong></div><Status tone="neutral">Backend managed</Status></div>
        <div className={styles.systemHint}>Database and model connectivity are handled by the backend service.</div>
        <Link href="/settings" className={styles.settingsLink}>Connection settings <ArrowUpRight size={13}/></Link>
      </Card>
    </div>
  </>;
}
