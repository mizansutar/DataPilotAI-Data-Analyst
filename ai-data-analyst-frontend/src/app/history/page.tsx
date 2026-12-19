"use client";
import { useEffect, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import { PageTitle, Card, Button, Status } from "@/components/ui";
import { api, asArray, readable } from "@/lib/api";
import type { HistoryItem } from "@/lib/types";
import styles from "../workspace.module.css";

export default function HistoryPage(){
 const [items,setItems]=useState<HistoryItem[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function load(){setBusy(true);setError("");try{setItems(asArray<HistoryItem>(await api.history()));}catch(e){setError(e instanceof Error?e.message:"Unable to load history");}finally{setBusy(false);}}
 useEffect(()=>{load();},[]);
 return <><PageTitle eyebrow="OBSERVABILITY" title="Execution History" description="Review recent activity recorded by your backend." action={<Button variant="secondary" onClick={load} disabled={busy}><RefreshCw size={14}/> Refresh</Button>}/>
 <Card title="Agent executions" subtitle={`${items.length} record(s)`}>{error&&<div className={styles.error}>{error}</div>}{items.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>EXECUTION</th><th>AGENT</th><th>STATUS</th><th>TIME</th></tr></thead><tbody>{items.map((h,i)=><tr key={String(h.id??i)}><td><div className={styles.historyTitle}>{h.user_input||h.question||h.message||h.type||"Agent execution"}</div></td><td>{h.agent||h.type||"—"}</td><td><Status tone={/fail|error/i.test(h.status||"")?"danger":"success"}>{h.status||"Recorded"}</Status></td><td>{h.created_at||h.timestamp||"—"}</td></tr>)}</tbody></table></div>:<div className={styles.noFiles}><History size={25}/><strong>{busy?"Loading history...":"No execution history yet"}</strong><span>Run an agent task and refresh this page.</span></div>}</Card></>;
}
