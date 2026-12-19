"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, ExternalLink, Server } from "lucide-react";
import { PageTitle, Card, Status } from "@/components/ui";
import { api } from "@/lib/api";
import styles from "../workspace.module.css";

export default function SettingsPage(){
 const [state,setState]=useState<"checking"|"online"|"offline">("checking");
 useEffect(()=>{api.health().then(()=>setState("online")).catch(()=>setState("offline"));},[]);
 return <><PageTitle eyebrow="CONFIGURATION" title="Settings" description="Review the frontend connection and local development configuration."/>
 <div className={styles.settingsGrid}><Card title="Backend connection" subtitle="FastAPI service"><div className={styles.settingLine}><div className={styles.settingIcon}><Server size={17}/></div><div><strong>API base URL</strong><span>{api.baseUrl}</span></div><Status tone={state==="online"?"success":state==="offline"?"danger":"warning"}>{state==="online"?"Connected":state==="offline"?"Offline":"Checking"}</Status></div><div className={styles.settingLine}><div className={styles.settingIcon}>{state==="online"?<CheckCircle2 size={17}/>:<CircleAlert size={17}/>}</div><div><strong>Health endpoint</strong><span>{state==="online"?"Backend responded successfully.":state==="offline"?"Unable to reach the backend.":"Checking service..."}</span></div></div><a className={styles.docsLink} href={`${api.baseUrl}/docs`} target="_blank" rel="noreferrer">Open FastAPI documentation <ExternalLink size={13}/></a></Card>
 <Card title="Environment configuration" subtitle="Local frontend variables"><div className={styles.configCode}>NEXT_PUBLIC_API_URL=http://127.0.0.1:8000</div><p className={styles.settingNote}>Configure this value in <code>.env.local</code> at the frontend project root, then restart the Next.js development server.</p></Card>
 <Card title="Security notes" subtitle="Before production deployment"><ul className={styles.securityList}><li>Keep Gemini and PostgreSQL credentials exclusively on the backend.</li><li>Enable authentication and per-user authorization.</li><li>Restrict CORS to trusted frontend origins.</li><li>Validate file access and enforce upload size limits.</li><li>Use a SELECT-only PostgreSQL role for the SQL agent.</li></ul></Card></div></>;
}
