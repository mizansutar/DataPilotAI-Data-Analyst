
"use client";

import { FormEvent, useState } from "react";
import { Play, ShieldCheck } from "lucide-react";

import { PageTitle, Card, Button, Status } from "@/components/ui";
import { ResultView } from "@/components/result-view";
import { api } from "@/lib/api";

import styles from "../workspace.module.css";

export default function SqlPage() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [thread] = useState(() => `sql-${Date.now()}`);

  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!question.trim()) return;

    setBusy(true);
    setError("");
    setResult("");

    try {
      const data = await api.sql(question, thread);

      // Extract the actual response from the backend
      setResult(data.response || "No response received from SQL agent.");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "SQL request failed"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="DATABASE INTELLIGENCE"
        title="SQL Analyst"
        description="Ask questions about your PostgreSQL database and review generated read-only SQL."
        action={
          <Status tone="success">
            <ShieldCheck size={12} />
            Read-only workflow
          </Status>
        }
      />

      <div className={styles.workspaceGrid}>
        <Card
          title="Ask your database"
          subtitle="Describe the result you need in natural language"
          className={styles.mainCard}
        >
          <form onSubmit={run} className={styles.agentForm}>
            <label>YOUR DATA QUESTION</label>

            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Example: Show the top 10 customers by total order value..."
              rows={5}
            />

            <div className={styles.formFoot}>
              <span>
                Generated queries are validated by the backend before execution.
              </span>

              <Button
                type="submit"
                disabled={busy || !question.trim()}
              >
                <Play size={13} />
                {busy ? "Running..." : "Run analysis"}
              </Button>
            </div>
          </form>

          {error && (
            <div className={styles.error}>
              {error}
            </div>
          )}

          {busy && (
            <div className={styles.output}>
              Analyzing your database...
            </div>
          )}

          {result && (
            <div className={styles.output}>
              <ResultView value={result} />
            </div>
          )}
        </Card>

        <Card
          title="How it works"
          subtitle="SQL agent execution flow"
        >
          <div className={styles.flow}>
            <div>
              <span>01</span>
              <div>
                <strong>Schema context</strong>
                <small>Reads table and column metadata</small>
              </div>
            </div>

            <i />

            <div>
              <span>02</span>
              <div>
                <strong>SQL generation</strong>
                <small>Converts your question into SQL</small>
              </div>
            </div>

            <i />

            <div>
              <span>03</span>
              <div>
                <strong>Query validation</strong>
                <small>Checks query safety and structure</small>
              </div>
            </div>

            <i />

            <div>
              <span>04</span>
              <div>
                <strong>Execution & answer</strong>
                <small>Runs read-only query and explains results</small>
              </div>
            </div>
          </div>

          <div className={styles.security}>
            <ShieldCheck size={17} />
            <span>
              Never expose database credentials in the browser.
              Use a dedicated SELECT-only database role.
            </span>
          </div>
        </Card>
      </div>
    </>
  );
}
