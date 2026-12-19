"use client";
import { ChangeEvent, useEffect, useState } from "react";
import { Download, File, FilePlus2, RefreshCw, Upload } from "lucide-react";
import { PageTitle, Card, Button, Status } from "@/components/ui";
import { api, asArray } from "@/lib/api";
import type { FileItem } from "@/lib/types";
import styles from "../workspace.module.css";

export default function DatasetsPage(){
 const [items,setItems]=useState<FileItem[]>([]);const [busy,setBusy]=useState(false);const [uploading,setUploading]=useState(false);const [error,setError]=useState("");const [message,setMessage]=useState("");
 async function load(){setBusy(true);setError("");try{setItems(asArray<FileItem>(await api.files()));}catch(e){setError(e instanceof Error?e.message:"Unable to load files");}finally{setBusy(false);}}
 useEffect(()=>{load();},[]);
 async function upload(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;setUploading(true);setError("");setMessage("");try{const r=await api.upload(file);setMessage(typeof r==="string"?r:"Upload completed.");await load();}catch(err){setError(err instanceof Error?err.message:"Upload failed");}finally{setUploading(false);e.target.value="";}}
 const name=(f:FileItem)=>f.filename||f.name||f.path||"Unnamed file";
 return <><PageTitle eyebrow="FILE MANAGEMENT" title="Datasets" description="Upload source files and access generated ETL outputs." action={<Button variant="secondary" onClick={load} disabled={busy}><RefreshCw size={14}/> Refresh</Button>}/>
 <Card title="Upload dataset" subtitle="Add a file to the backend data workspace"><div className={styles.uploadZone}><div className={styles.uploadIcon}><Upload size={21}/></div><div><strong>Choose a dataset to upload</strong><span>CSV, JSON or Parquet. Upload limits are enforced by the backend.</span></div><label className={styles.fileButton}>{uploading?"Uploading...":"Browse files"}<input type="file" accept=".csv,.json,.parquet,.pq" onChange={upload} disabled={uploading}/></label></div>{message&&<div className={styles.successMsg}>{message}</div>}{error&&<div className={styles.error}>{error}</div>}</Card>
 <div className={styles.fileCard}><Card title="Workspace files" subtitle={`${items.length} file(s) returned by backend`} action={<Status tone="neutral">{busy?"Refreshing":"Synced on demand"}</Status>}>
 {items.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>FILE NAME</th><th>TYPE</th><th>SIZE</th><th>LOCATION</th><th>ACTION</th></tr></thead><tbody>{items.map((f,i)=>{const n=name(f);const folder=f.folder||((f.path||"").includes("output")?"output":"data");return <tr key={`${n}-${i}`}><td><div className={styles.fileName}><File size={16}/><strong>{n}</strong></div></td><td>{f.type||n.split(".").pop()?.toUpperCase()||"FILE"}</td><td>{typeof f.size==="number"?`${(f.size/1024).toFixed(1)} KB`:"—"}</td><td><span className={styles.pathTag}>{folder}</span></td><td><a className={styles.download} href={api.downloadUrl(n,folder)} target="_blank" rel="noreferrer"><Download size={13}/> Download</a></td></tr>})}</tbody></table></div>:<div className={styles.noFiles}><FilePlus2 size={25}/><strong>{busy?"Loading files...":"No files found"}</strong><span>Upload a dataset to get started. Files are listed from your backend workspace.</span></div>}
 </Card></div></>;
}
