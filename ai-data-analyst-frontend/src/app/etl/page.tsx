"use client";
import { FormEvent, useState } from "react";
import { ArrowRight, FileSpreadsheet, Play, Workflow } from "lucide-react";
import { PageTitle, Card, Button, Status } from "@/components/ui";
import { ResultView } from "@/components/result-view";
import { api } from "@/lib/api";
import styles from "../workspace.module.css";

export default function EtlPage(){
 const [instruction,setInstruction]=useState("");const [result,setResult]=useState<unknown>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [thread]=useState(()=>`etl-${Date.now()}`);
 async function run(e:FormEvent){e.preventDefault();if(!instruction.trim())return;setBusy(true);setError("");setResult(null);try{setResult(await api.etl(instruction,thread));}catch(err){setError(err instanceof Error?err.message:"ETL request failed");}finally{setBusy(false);}}
 const examples=["Inspect data/customers.csv and report data quality issues","Remove duplicate rows and save the cleaned dataset as customers_clean.csv","Sort sales.csv by amount in descending order and save the result"];
 return <><PageTitle eyebrow="DATA OPERATIONS" title="ETL Workspace" description="Extract, inspect, transform and save datasets using natural language." action={<Status tone="success">ETL agent</Status>}/>
 <div className={styles.workspaceGrid}><Card title="Describe your data task" subtitle="Tell the ETL agent what to do with your dataset" className={styles.mainCard}>
 <form onSubmit={run} className={styles.agentForm}><label>ETL INSTRUCTION</label><textarea value={instruction} onChange={e=>setInstruction(e.target.value)} placeholder="Example: Load data/sales.csv, remove duplicate rows, drop empty rows and save as sales_clean.csv..." rows={5}/><div className={styles.formFoot}><span>Supported formats: CSV, JSON and Parquet (subject to installed dependencies).</span><Button type="submit" disabled={busy||!instruction.trim()}><Play size={13}/>{busy?"Processing...":"Run ETL task"}</Button></div></form>
 <div className={styles.exampleList}><label>TRY AN EXAMPLE</label>{examples.map(x=><button key={x} onClick={()=>setInstruction(x)}>{x}<ArrowRight size={13}/></button>)}</div>
 {error&&<div className={styles.error}>{error}</div>}{result!==null&&<div className={styles.output}><ResultView value={result}/></div>}
 </Card><Card title="Pipeline capabilities" subtitle="Available operations"><div className={styles.capabilities}><div><FileSpreadsheet/><strong>Extract</strong><span>Read CSV, JSON, Parquet and JSON API responses.</span></div><div><Workflow/><strong>Transform</strong><span>Filter, sort, rename, remove duplicates and handle null rows.</span></div><div><ArrowRight/><strong>Load</strong><span>Save processed outputs to the output workspace.</span></div></div><div className={styles.security}>Use files inside the backend's permitted data and output directories. The backend controls file access.</div></Card></div></>;
}
