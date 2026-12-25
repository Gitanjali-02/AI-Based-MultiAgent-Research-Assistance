import os
import re
import requests
from datetime import datetime
from dotenv import load_dotenv
from openai import OpenAI
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer,
    PageBreak, HRFlowable
)

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
SERPAPI_API_KEY = os.getenv("SERPAPI_API_KEY")

MODEL = "meta-llama/llama-3.1-8b-instruct"

client = None

if OPENROUTER_API_KEY:
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=OPENROUTER_API_KEY,
        timeout=90
    )


# ---------------- LLM ----------------

def call_llm(system, user):
    try:
        if not client:
            return "LLM Error: OPENROUTER_API_KEY is missing in .env"

        res = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user}
            ],
            temperature=0.3,
            max_tokens=2048
        )

        answer = res.choices[0].message.content

        if not answer:
            return "LLM Error: Empty response from OpenRouter"

        return answer.strip()

    except Exception as e:
        print(f"LLM Error: {e}")
        return f"LLM Error: {str(e)}"


# ---------------- WEB SEARCH ----------------

def search(query):
    try:
        if not SERPAPI_API_KEY:
            return []

        url = "https://serpapi.com/search.json"

        params = {
            "engine": "google",
            "q": query,
            "api_key": SERPAPI_API_KEY,
            "num": 10
        }

        response = requests.get(
            url,
            params=params,
            timeout=20
        )

        response.raise_for_status()
        data = response.json()

        results = []

        for item in data.get("organic_results", []):

            title = (item.get("title") or "").strip()
            link = (item.get("link") or "").strip()
            snippet = (item.get("snippet") or "").strip()

            if title or snippet:
                results.append({
                    "title": title or "Research Source",
                    "link": link,
                    "snippet": snippet
                })

        return results

    except Exception as e:
        # पूर्ण error मध्ये API key असलेली URL येते, म्हणून फक्त प्रकार छापा
        status = getattr(getattr(e, "response", None), "status_code", "")
        print(f"Search Error: {type(e).__name__} {status}")
        return []


# ---------------- PDF STYLES ----------------

def get_pdf_styles():

    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="CoverTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=25,
        leading=33,
        textColor=colors.black,
        alignment=TA_CENTER,
        spaceAfter=25
    ))

    styles.add(ParagraphStyle(
        name="SectionHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=20,
        textColor=colors.black,
        spaceBefore=16,
        spaceAfter=9,
        keepWithNext=True
    ))

    styles.add(ParagraphStyle(
        name="ReportBody",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=10,
        leading=16,
        alignment=TA_JUSTIFY,
        textColor=colors.black,
        spaceAfter=9
    ))

    styles.add(ParagraphStyle(
        name="ReportBullet",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=10,
        leading=15,
        leftIndent=20,
        firstLineIndent=-12,
        textColor=colors.black,
        spaceAfter=7
    ))

    styles.add(ParagraphStyle(
        name="SmallText",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.black,
        alignment=TA_CENTER
    ))

    styles.add(ParagraphStyle(
        name="ReferenceText",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.black,
        spaceAfter=10
    ))

    return styles


# ---------------- MARKDOWN FORMATTING ----------------

def format_inline(text):

    text = escape(str(text))

    text = re.sub(
        r"\*\*(.+?)\*\*",
        r"<b>\1</b>",
        text
    )

    text = re.sub(
        r"(?<!\*)\*([^*]+)\*(?!\*)",
        r"<i>\1</i>",
        text
    )

    return text


# ---------------- REMOVE DUPLICATE SUMMARY ----------------

def remove_executive_summary(text):

    lines = text.splitlines()
    result = []
    skip_summary = False
    summary_removed = False

    for line in lines:

        clean = line.strip().lower()

        is_summary_heading = bool(
            re.match(
                r"^#{0,6}\s*(\*\*)?executive summary(\*\*)?\s*$",
                clean
            )
        )

        if is_summary_heading:

            if not summary_removed:
                summary_removed = True

            skip_summary = True
            continue

        if skip_summary:

            if re.match(r"^#{1,6}\s+", line.strip()):
                skip_summary = False
            else:
                continue

        result.append(line)

    return "\n".join(result)


# ---------------- PAGE HEADER AND FOOTER ----------------

def add_page_number(canvas, doc):

    canvas.saveState()

    page_width, page_height = A4

    if doc.page > 1:

        canvas.setFont("Helvetica-Bold", 9)
        canvas.setFillColor(colors.black)

        canvas.drawString(
            doc.leftMargin,
            page_height - 0.45 * inch,
            "SMARTRESEARCH AI"
        )

        canvas.setStrokeColor(colors.black)

        canvas.line(
            doc.leftMargin,
            page_height - 0.55 * inch,
            page_width - doc.rightMargin,
            page_height - 0.55 * inch
        )

    canvas.setStrokeColor(colors.black)

    canvas.line(
        doc.leftMargin,
        0.55 * inch,
        page_width - doc.rightMargin,
        0.55 * inch
    )

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.black)

    canvas.drawString(
        doc.leftMargin,
        0.35 * inch,
        "Generated by SmartResearch AI"
    )

    canvas.drawRightString(
        page_width - doc.rightMargin,
        0.35 * inch,
        f"Page {doc.page}"
    )

    canvas.restoreState()


# ---------------- REPORT CONTENT PARSER ----------------

def add_report_content(content, text, styles):

    paragraph_buffer = []

    def add_paragraph():

        if paragraph_buffer:

            paragraph_text = " ".join(paragraph_buffer)

            content.append(
                Paragraph(
                    format_inline(paragraph_text),
                    styles["ReportBody"]
                )
            )

            paragraph_buffer.clear()

    for line in text.splitlines():

        line = line.strip()

        if not line:
            add_paragraph()
            continue

        heading_match = re.match(r"^#{1,6}\s+(.+)$", line)

        if heading_match:

            add_paragraph()

            content.append(
                Paragraph(
                    format_inline(heading_match.group(1)),
                    styles["SectionHeading"]
                )
            )

            continue

        if (
            line.startswith("**")
            and line.endswith("**")
            and line.count("**") == 2
        ):

            add_paragraph()

            content.append(
                Paragraph(
                    format_inline(line[2:-2].strip()),
                    styles["SectionHeading"]
                )
            )

            continue

        numbered = re.match(r"^(\d+)[.)]\s+(.+)$", line)

        if numbered:

            add_paragraph()

            content.append(
                Paragraph(
                    f"<b>{numbered.group(1)}.</b> "
                    f"{format_inline(numbered.group(2))}",
                    styles["ReportBullet"]
                )
            )

            continue

        if re.match(r"^[-*•]\s+", line):

            add_paragraph()

            item = re.sub(r"^[-*•]\s+", "", line)

            content.append(
                Paragraph(
                    f"&bull; {format_inline(item)}",
                    styles["ReportBullet"]
                )
            )

            continue

        paragraph_buffer.append(line)

    add_paragraph()


# ---------------- PROFESSIONAL PDF ----------------

def create_pdf(
    text,
    filename="report.pdf",
    summary=None,
    sources=None,
    title=None
):

    try:

        if not text or not text.strip():
            print("PDF creation failed: Empty report")
            return None

        os.makedirs(
            os.path.dirname(filename) or ".",
            exist_ok=True
        )

        styles = get_pdf_styles()

        doc = SimpleDocTemplate(
            filename,
            pagesize=A4,
            rightMargin=0.8 * inch,
            leftMargin=0.8 * inch,
            topMargin=0.85 * inch,
            bottomMargin=0.8 * inch,
            title="SmartResearch AI Report",
            author="SmartResearch AI"
        )

        lines = text.strip().splitlines()

        report_title = (title or "").strip() or "Research Report"
        title_index = -1

        # title दिलं नसेल तर फक्त "# Heading" ला title माना
        if not title:
            for i, line in enumerate(lines):
                if line.strip().startswith("# "):
                    report_title = line.strip()[2:].replace("**", "").strip()
                    title_index = i
                    break

        # COVER PAGE

        content = [
            Spacer(1, 1.5 * inch),

            Paragraph(
                "SMARTRESEARCH AI",
                ParagraphStyle(
                    "Brand",
                    fontName="Helvetica-Bold",
                    fontSize=14,
                    textColor=colors.black,
                    alignment=TA_CENTER,
                    spaceAfter=35
                )
            ),

            HRFlowable(
                width="45%",
                thickness=1,
                color=colors.black,
                hAlign="CENTER"
            ),

            Spacer(1, 0.5 * inch),

            Paragraph(
                format_inline(report_title),
                styles["CoverTitle"]
            ),

            Spacer(1, 0.3 * inch),

            Paragraph(
                "COMPREHENSIVE RESEARCH REPORT",
                styles["SmallText"]
            ),

            Spacer(1, 1.2 * inch),

            Paragraph(
                "Generated on: " +
                datetime.now().strftime("%d %B %Y, %I:%M %p"),
                styles["SmallText"]
            ),

            Spacer(1, 0.3 * inch),

            Paragraph(
                "Generated using AI-powered research and analysis",
                styles["SmallText"]
            ),

            PageBreak()
        ]

        # EXECUTIVE SUMMARY - ONLY ONCE

        if summary and summary.strip():

            content.append(
                Paragraph(
                    "Executive Summary",
                    styles["SectionHeading"]
                )
            )

            add_report_content(
                content,
                summary,
                styles
            )

            content.append(Spacer(1, 0.2 * inch))

            content.append(
                HRFlowable(
                    width="100%",
                    thickness=0.7,
                    color=colors.black
                )
            )

        # MAIN REPORT

        report_lines = [
            line for i, line in enumerate(lines)
            if i != title_index
        ]

        main_report = "\n".join(report_lines)

        main_report = remove_executive_summary(main_report)

        add_report_content(
            content,
            main_report,
            styles
        )

        # REFERENCES

        if sources:

            content.append(Spacer(1, 0.2 * inch))

            content.append(
                Paragraph(
                    "Sources and Research References",
                    styles["SectionHeading"]
                )
            )

            content.append(
                Paragraph(
                    "The following sources were retrieved during web research.",
                    styles["ReportBody"]
                )
            )

            for index, source in enumerate(sources, start=1):

                if isinstance(source, dict):

                    source_title = source.get("title") or "Research Source"
                    link = source.get("link") or ""
                    snippet = source.get("snippet", "")

                else:

                    source_title = "Research Source"
                    link = ""
                    snippet = str(source)

                reference = (
                    f"<b>{index}. {escape(str(source_title))}</b>"
                )

                if link.startswith(("https://", "http://")):

                    safe_link = escape(link, {'"': '&quot;'})

                    reference += (
                        f'<br/><link href="{safe_link}" '
                        f'color="black">{escape(link)}</link>'
                    )

                if snippet:
                    reference += f"<br/>{escape(str(snippet))}"

                content.append(
                    Paragraph(
                        reference,
                        styles["ReferenceText"]
                    )
                )

        doc.build(
            content,
            onFirstPage=add_page_number,
            onLaterPages=add_page_number
        )

        if os.path.exists(filename):
            print(f"PDF created successfully: {filename}")
            return filename

        return None

    except Exception as e:

        print(f"PDF creation failed: {e}")
        return None