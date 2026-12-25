import os
import re
import json
import uuid
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

from utils import search, call_llm, create_pdf
from agents import planner, critic, improver, writer, summarizer


# ---------------- CLEAN SUMMARY ----------------

def clean_summary(summary):
    if not summary:
        return summary

    lines = summary.strip().splitlines()

    if lines and re.match(
        r"^\s*(#{1,6}\s*)?(Executive Summary)\s*[:：—-]\s*.+$",
        lines[0],
        re.IGNORECASE
    ):
        lines = lines[1:]

    return "\n".join(lines).strip()


# ---------------- NORMALIZE URL ----------------

def normalize_url(url):
    if not url:
        return ""

    try:
        parts = urlsplit(url.strip())

        query_params = [
            (key, value)
            for key, value in parse_qsl(parts.query)
            if not key.lower().startswith("utm_")
            and key.lower() not in ["fbclid", "gclid"]
        ]

        return urlunsplit((
            parts.scheme.lower(),
            parts.netloc.lower(),
            parts.path.rstrip("/"),
            urlencode(query_params),
            ""
        ))

    except Exception:
        return url.strip().lower()


# ---------------- REMOVE DUPLICATE SOURCES ----------------

def remove_duplicate_sources(sources):
    unique_sources = []
    seen = set()

    for item in sources:

        if not isinstance(item, dict):
            continue

        title = str(item.get("title") or "").strip()
        link = str(item.get("link") or "").strip()
        snippet = str(item.get("snippet") or "").strip()

        if not title and not link and not snippet:
            continue

        if link:
            key = normalize_url(link)
        elif title:
            key = title.lower()
        else:
            key = snippet.lower()

        if key in seen:
            continue

        seen.add(key)

        unique_sources.append({
            "title": title or "Research Source",
            "link": link,
            "snippet": snippet
        })

    return unique_sources


# ---------------- VERIFY CLAIMS ----------------

def verify_claims(report_text, sources, max_claims=8):
    """Frontend ला हव्या त्या format मध्ये claim verification परत देतो."""

    result = {"verified": [], "unverified": [], "contradictions": []}

    # Source चे क्रमांक UI मधल्या क्रमांकांशी जुळतात
    numbered_sources = "\n".join(
        f"[{number}] {item['snippet'][:500]}"
        for number, item in enumerate(sources, start=1)
        if item.get("snippet")
    )

    prompt = f"""
Pick up to {max_claims} important factual claims from the report and check each one
ONLY against the numbered sources. Do not use your own knowledge.

Return only JSON in exactly this shape:
{{
  "verified": [{{"claim": "...", "sources": [1, 2]}}],
  "unverified": [{{"claim": "..."}}],
  "contradictions": [{{"claim": "what the sources disagree on"}}]
}}

A claim is "verified" only if a listed source directly supports it.
Use an empty list when there is nothing to add.

Report:
{report_text[:6000]}

Sources:
{numbered_sources}
"""

    response = call_llm(
        "You are a strict fact checker. Reply with valid JSON only.",
        prompt
    )

    try:
        # ```json ... ``` किंवा जास्तीचा मजकूर असला तरी JSON भाग घेतो
        start = response.index("{")
        end = response.rindex("}") + 1
        data = json.loads(response[start:end])
    except (AttributeError, ValueError):
        print("Claim verification failed:", str(response)[:500])
        return result

    for group in result:
        items = data.get(group)

        if not isinstance(items, list):
            continue

        for item in items:
            if not isinstance(item, dict):
                continue

            claim = str(item.get("claim") or "").strip()

            if not claim:
                continue

            target = group

            if group == "verified":
                numbers = item.get("sources")
                numbers = [
                    n for n in numbers
                    if isinstance(n, int) and 1 <= n <= len(sources)
                ] if isinstance(numbers, list) else []

                # खरा source क्रमांक नसेल तर verified मानू नका
                if numbers:
                    claim += f" (Source {', '.join(map(str, numbers))})"
                else:
                    target = "unverified"

            result[target].append({"claim": claim})

    return result


# ---------------- KEY FINDINGS ----------------

def extract_key_findings(text, limit=5):
    """फक्त खरे bullet / numbered मुद्दे घेतो, section headings नाही."""

    findings = []

    for line in text.splitlines():

        match = re.match(r"^\s*(?:[-*•]|\d+[.)])\s+(.+)$", line)

        if not match:
            continue

        finding = match.group(1).strip()

        # "1. Introduction" किंवा "- **Key Concepts:**" सारखी headings वगळा
        if len(finding.replace("*", "").strip()) < 30:
            continue

        findings.append(finding)

        if len(findings) >= limit:
            break

    return findings


# ---------------- RUN RESEARCH ----------------

def run_research(topic, progress_callback=None, settings=None):

    def update_progress(percent, stage, message):
        if progress_callback:
            progress_callback(percent, stage, message)

    # STEP 1: VALIDATE

    topic = topic.strip()

    if not topic:
        raise ValueError("Research topic cannot be empty.")

    update_progress(
        10,
        "Planning",
        "Generating research queries..."
    )

    # STEP 2: PLANNING

    plan = planner(topic)

    queries = [
        item["query"]
        for item in plan
        if isinstance(item, dict) and item.get("query")
    ]

    if not queries:
        queries = [
            f"{topic} overview and fundamentals",
            f"{topic} applications and real-world examples",
            f"{topic} benefits challenges and future scope"
        ]

    # STEP 3: WEB SEARCH

    update_progress(
        20,
        "Searching",
        "Searching the web..."
    )

    with ThreadPoolExecutor(max_workers=3) as executor:
        results = list(executor.map(search, queries))

    source_details = [
        item
        for sublist in results
        for item in sublist
        if isinstance(item, dict)
    ]

    # REMOVE DUPLICATES

    source_details = remove_duplicate_sources(source_details)

    # USER ने निवडलेले पर्याय
    settings = settings or {}

    try:
        sources_limit = int(settings.get("sourcesLimit") or 15)
    except (TypeError, ValueError):
        sources_limit = 15

    source_details = source_details[:max(5, min(sources_limit, 30))]

    max_claims = {
        "Standard": 5,
        "Thorough": 8,
        "Deep Audit": 12
    }.get(str(settings.get("verificationLevel")), 8)

    # PLAIN TEXT SNIPPETS FOR AI PIPELINE

    flat = [
        item["snippet"]
        for item in source_details
        if item.get("snippet")
    ]

    original_context = "\n".join(flat)

    if not original_context.strip():
        raise Exception(
            "No search results found. Please try again."
        )

    # STEP 4: MEMORY

    update_progress(
        40,
        "Processing",
        "Creating research embeddings..."
    )

    from memory import Memory

    memory = Memory()
    memory.add(flat)

    # STEP 5: RETRIEVE CONTEXT

    update_progress(
        50,
        "Retrieving Context",
        "Finding relevant information..."
    )

    context = memory.search(topic)
    context_text = "\n".join(context)

    if not context_text.strip():
        context_text = original_context

    # STEP 6: WRITER

    update_progress(
        60,
        "Writing",
        "Writer agent generating report..."
    )

    draft = writer(context_text, topic)

    if not draft or draft.startswith("LLM Error:"):
        raise Exception(f"Writer Agent Error: {draft}")

    # STEP 7: CRITIC

    update_progress(
        68,
        "Critic Analysis",
        "Checking report quality..."
    )

    critique_text = critic(draft)

    # STEP 8: IMPROVER

    update_progress(
        75,
        "Improving",
        "Improving the research report..."
    )

    corrected = improver(draft, critique_text)

    if not corrected or corrected.startswith("LLM Error:"):
        raise Exception("Improver agent failed.")

    # STEP 9: VERIFICATION

    update_progress(
        82,
        "Verification",
        "Verifying report against sources..."
    )

    verification = verify_claims(corrected, source_details, max_claims)

    # STEP 10: SUMMARY

    update_progress(
        88,
        "Summarizing",
        "Generating executive summary..."
    )

    final_summary = summarizer(corrected)

    if not final_summary or final_summary.startswith("LLM Error:"):
        final_summary = "Executive summary could not be generated."
    else:
        final_summary = clean_summary(final_summary)

    # STEP 11: CONFIDENCE

    update_progress(
        92,
        "Quality Check",
        "Assessing research quality..."
    )

    confidence_prompt = f"""
Based on the research report below, provide a confidence score
between 0 and 100 and a brief explanation.

Report:
{corrected[:2000]}

Format:
Score: [0-100]
Confidence Assessment: [Brief explanation]
"""

    confidence = call_llm(
        "You are a research quality assessor. Evaluate report quality objectively.",
        confidence_prompt
    )

    # LLM fail झाला तर error message score म्हणून दाखवू नका
    if not confidence or confidence.startswith("LLM Error:"):
        confidence = None

    # STEP 12: PDF GENERATION

    update_progress(
        95,
        "PDF Generation",
        "Creating professional PDF report..."
    )

    os.makedirs("reports", exist_ok=True)

    pdf_filename = f"research_{uuid.uuid4().hex[:10]}.pdf"
    pdf_path = os.path.join("reports", pdf_filename)

    # PDF receives structured source details

    generated_pdf = create_pdf(
        corrected,
        pdf_path,
        summary=final_summary,
        sources=source_details[:30],
        title=topic
    )

    if not generated_pdf:
        pdf_path = None

    # STEP 13: KEY FINDINGS

    update_progress(
        98,
        "Finalizing",
        "Preparing final research report..."
    )

    key_findings = extract_key_findings(corrected)

    if not key_findings:

        paragraphs = [
            p.strip()
            for p in corrected.split("\n\n")
            if p.strip()
        ]

        key_findings = paragraphs[:5]

    # STEP 14: FINAL REPORT

    report = {
        "title": topic,
        "summary": final_summary,
        "keyFindings": key_findings,
        "detailedAnalysis": corrected,

        # Actual source title, link and snippet
        "sources": source_details[:30],

        # Backward compatibility
        "sourceDetails": source_details[:30],

        # Plain text snippets for older code
        "sourceSnippets": flat[:30],

        "verifiedClaims": verification,
        "confidence": confidence,
        "completedAt": datetime.now().isoformat(),
        "pdfPath": pdf_path
    }

    update_progress(
        100,
        "Completed",
        "Research completed successfully."
    )

    return report