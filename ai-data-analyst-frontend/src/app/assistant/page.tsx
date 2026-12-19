
"use client";

import { FormEvent, useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  UserRound,
  Database,
  Workflow
} from "lucide-react";

import { PageTitle, Card, Button, Status } from "@/components/ui";
import { ResultView } from "@/components/result-view";
import { api } from "@/lib/api";
import styles from "../workspace.module.css";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type AgentResponse = {
  agent: string;
  response: string;
  thread_id: string;
};

export default function AssistantPage() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [thread] = useState(() => `web-${Date.now()}`);

  async function send(e?: FormEvent) {
    e?.preventDefault();

    if (!input.trim() || busy) return;

    const prompt = input.trim();

    setInput("");
    setError("");

    setMessages((m) => [
      ...m,
      {
        role: "user",
        content: prompt
      }
    ]);

    setBusy(true);

    try {
      const data: AgentResponse = await api.chat(
        prompt,
        thread
      );

      // Display only the actual assistant response.
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: data.response || "No response received."
        }
      ]);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Request failed"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="SUPERVISOR AGENT"
        title="AI Assistant"
        description="Ask a data question. The supervisor routes it to the right specialist agent."
        action={
          <Status tone="success">
            Supervisor ready
          </Status>
        }
      />

      <div className={styles.workspaceGrid}>
        <Card
          title="Conversation"
          subtitle="SQL, ETL and general data questions"
          className={styles.mainCard}
        >
          <div className={styles.chatArea}>
            {!messages.length && (
              <div className={styles.welcome}>
                <div className={styles.welcomeIcon}>
                  <Sparkles size={24} />
                </div>

                <h2>What would you like to analyse?</h2>

                <p>
                  Ask in plain language. The supervisor will
                  decide whether SQL or ETL is the right tool.
                </p>

                <div className={styles.suggestions}>
                  {[
                    "Show me a summary of my database",
                    "Inspect the uploaded customer dataset",
                    "Find total sales by month"
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setInput(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                className={`${styles.message} ${
                  m.role === "user"
                    ? styles.userMessage
                    : ""
                }`}
                key={i}
              >
                <div className={styles.messageAvatar}>
                  {m.role === "user" ? (
                    <UserRound size={15} />
                  ) : (
                    <Bot size={15} />
                  )}
                </div>

                <div className={styles.messageBody}>
                  <span>
                    {m.role === "user"
                      ? "YOU"
                      : "AI DATA ANALYST"}
                  </span>

                  {m.role === "user" ? (
                    <p>{m.content}</p>
                  ) : (
                    <ResultView value={m.content} />
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className={styles.thinking}>
                <span />
                <span />
                <span />
                Agent is working...
              </div>
            )}
          </div>

          {error && (
            <div className={styles.error}>
              {error}
            </div>
          )}

          <form
            className={styles.composer}
            onSubmit={send}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question about your data..."
              rows={2}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send();
                }
              }}
            />

            <Button
              type="submit"
              disabled={busy || !input.trim()}
            >
              <Send size={14} />
              Send
            </Button>
          </form>

          <div className={styles.composerFoot}>
            Enter to send · Shift + Enter for a new line
          </div>
        </Card>

        <Card
          title="Agent routing"
          subtitle="Supervisor capabilities"
        >
          <div className={styles.agentInfo}>
            <div className={styles.agentIcon}>
              <Bot size={17} />
            </div>

            <div>
              <strong>Supervisor</strong>
              <span>Intent classification and routing</span>
            </div>

            <Status tone="success">Active</Status>
          </div>

          <div className={styles.agentInfo}>
            <div className={`${styles.agentIcon} ${styles.blue}`}>
              <Database size={17} />
            </div>

            <div>
              <strong>SQL Analyst</strong>
              <span>Database questions and read-only SQL</span>
            </div>
          </div>

          <div className={styles.agentInfo}>
            <div className={`${styles.agentIcon} ${styles.green}`}>
              <Workflow size={17} />
            </div>

            <div>
              <strong>ETL Analyst</strong>
              <span>Inspect, transform and save datasets</span>
            </div>
          </div>

          <p className={styles.notice}>
            Use SQL Analyst or ETL Workspace for direct
            control over a specific agent.
          </p>
        </Card>
      </div>
    </>
  );
}
