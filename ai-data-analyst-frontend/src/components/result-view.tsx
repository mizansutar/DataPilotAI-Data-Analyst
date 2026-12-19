"use client";
import { Copy, Check } from "lucide-react";
import { useState } from "react";
import styles from "./result-view.module.css";
import { readable } from "@/lib/api";

export function ResultView({ value }: { value: unknown }) {
  const [copied, setCopied] = useState(false);
  const text = readable(value);
  async function copy() { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1400); }
  return <div className={styles.result}><div className={styles.resultTop}><span>AGENT RESPONSE</span><button onClick={copy}>{copied ? <Check size={13}/> : <Copy size={13}/>} {copied ? "Copied" : "Copy"}</button></div><pre>{text}</pre></div>;
}
