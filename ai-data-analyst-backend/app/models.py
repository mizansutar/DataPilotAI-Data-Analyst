from typing import Annotated, TypedDict
from pydantic import BaseModel, Field
from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages


class AgentState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    user_input: str
    curated_query: str
    schema_context: str
    generated_sql: str
    sql_result: str
    final_result: str
    is_safe: bool
    judge_comments: str


class ETLState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    user_input: str


class SupervisorState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    user_input: str
    route: str
    response: str
    thread_id: str


class SQLJudge(BaseModel):
    approved: bool = Field(description="Whether the SQL is safe and answers the question.")
    score: int = Field(ge=0, le=10)
    comments: str
    suggestions: str = ""


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    thread_id: str = Field(default="default", min_length=1, max_length=128)


class AgentRequest(ChatRequest):
    pass


class AgentResponse(BaseModel):
    agent: str
    response: str
    thread_id: str
