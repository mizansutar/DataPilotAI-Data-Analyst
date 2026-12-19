from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver

from app.models import SupervisorState
from app.llm import get_llm, response_text
from app.sql_agent import run_sql_agent
from app.etl_agent import run_etl_agent


ROUTER_PROMPT = """Classify the user's request into exactly one label:
SQL: asks questions about data already stored in PostgreSQL (counts, totals, trends, records).
ETL: asks to upload, inspect, extract, clean, transform, convert, filter, sort or save files/API datasets.
GENERAL: greetings, help, or unrelated requests.
Return exactly SQL, ETL, or GENERAL."""


def route_node(state: SupervisorState):
    decision = response_text(get_llm().invoke([
        SystemMessage(content=ROUTER_PROMPT),
        HumanMessage(content=state["user_input"]),
    ])).upper()
    route = "sql" if "SQL" in decision else "etl" if "ETL" in decision else "general"
    return {"route": route}


def sql_node(state: SupervisorState):
    result = run_sql_agent(state["user_input"], state.get("thread_id", "default") + "-sql")
    return {"response": result["response"]}


def etl_node(state: SupervisorState):
    return {"response": run_etl_agent(state["user_input"], state.get("thread_id", "default") + "-etl")}


def general_node(state: SupervisorState):
    prompt = (
        "You are the assistant for an AI Data Analyst platform. Explain briefly that "
        "you can answer PostgreSQL questions and process datasets. Ask for a dataset "
        "path or upload when needed.\nUser: " + state["user_input"]
    )
    return {"response": response_text(get_llm().invoke(prompt))}


def choose(state: SupervisorState):
    return state.get("route", "general")


graph = StateGraph(SupervisorState)
graph.add_node("route", route_node)
graph.add_node("sql", sql_node)
graph.add_node("etl", etl_node)
graph.add_node("general", general_node)
graph.add_edge(START, "route")
graph.add_conditional_edges("route", choose, {"sql": "sql", "etl": "etl", "general": "general"})
graph.add_edge("sql", END)
graph.add_edge("etl", END)
graph.add_edge("general", END)
supervisor = graph.compile(checkpointer=InMemorySaver())


def run_supervisor(message: str, thread_id: str = "default") -> dict:
    state = supervisor.invoke(
        {"user_input": message, "thread_id": thread_id},
        config={"configurable": {"thread_id": thread_id}, "recursion_limit": 20},
    )
    return {"agent": state.get("route", "general"), "response": state.get("response", "")}
