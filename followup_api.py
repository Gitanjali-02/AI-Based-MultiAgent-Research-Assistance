
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Any
import json

from utils import call_llm

router = APIRouter()


class FollowUpRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    title: str = ""
    report: Any = ""
    sources: list[Any] = Field(default_factory=list)


@router.post("/api/follow-up")
def follow_up(data: FollowUpRequest):

    try:
        # Convert report object into readable text
        if isinstance(data.report, dict):
            report_text = json.dumps(
                data.report,
                ensure_ascii=False,
                indent=2,
                default=str
            )
        else:
            report_text = str(data.report)

        # Convert source objects into readable text
        source_list = []

        for number, source in enumerate(data.sources[:30], start=1):

            if isinstance(source, dict):
                title = source.get("title") or source.get("name") or "Untitled source"
                link = source.get("link") or source.get("url") or ""
                snippet = source.get("snippet") or source.get("description") or ""

                source_text = (
                    f"[Source {number}]\n"
                    f"Title: {title}\n"
                    f"Link: {link}\n"
                    f"Details: {snippet}"
                )

            else:
                source_text = f"[Source {number}] {str(source)}"

            source_list.append(source_text[:1000])

        sources_text = "\n\n".join(source_list)

        prompt = f"""
Research Topic: {data.title}

Research Report:
{report_text[:10000]}

Research Sources:
{sources_text}

User Question:
{data.question}

Instructions:
- Answer using the research report and sources.
- Mention source numbers when relevant.
- Do not invent facts or sources.
- If information is unavailable, clearly say so.
- Reply in the same language as the question.
"""

        answer = call_llm(
            "You are a helpful research assistant. "
            "Answer follow-up questions accurately using the provided "
            "research report and sources. Do not make up information.",
            prompt
        )

        if not answer:
            raise HTTPException(
                status_code=502,
                detail="AI did not return an answer."
            )

        answer = str(answer).strip()

        if answer.startswith("LLM Error:") or answer.startswith("Error:"):
            raise HTTPException(
                status_code=502,
                detail=answer
            )

        return {
            "status": "success",
            "answer": answer
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Follow-up API Error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Follow-up request failed. Please try again."
        )
