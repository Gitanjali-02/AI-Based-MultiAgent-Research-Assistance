import streamlit as st

from pipeline import run_research
from memory import Memory
from utils import call_llm

st.set_page_config(page_title="Multi-Agent Research System", layout="wide")

st.title("AI-Powered Research Automation System")

page = st.radio("Page", ["Research", "Assistant"],
                horizontal=True, label_visibility="collapsed")

if page == "Research":
    topic = st.text_input("Enter Topic").strip()

    if st.button("Generate"):
        if len(topic) < 3:
            st.warning("Enter a valid topic")
        else:
            try:
                with st.spinner("Researching..."):
                    report = run_research(topic)
                    memory = Memory()
                    memory.add(report["sourceSnippets"])

                st.session_state.report = report
                st.session_state.memory = memory
            except Exception as error:
                st.error(f"Research failed: {error}")

    if "report" in st.session_state:
        report = st.session_state.report

        st.header(report["title"])
        st.subheader("Executive Summary")
        st.markdown(report["summary"])
        st.subheader("Detailed Analysis")
        st.markdown(report["detailedAnalysis"])
        st.subheader("Sources")

        for number, source in enumerate(report["sources"], start=1):
            st.write(f"{number}. {source['title']}")
            if source["link"].startswith(("http://", "https://")):
                st.write(source["link"])

else:
    if "memory" not in st.session_state:
        st.warning("Generate a report first")
    else:
        question = st.text_input("Ask question").strip()

        if st.button("Ask") and question:
            context = "\n".join(st.session_state.memory.search(question))

            with st.spinner("Thinking..."):
                answer = call_llm(
                    "Answer only from the given context.",
                    f"Context:\n{context}\n\nQuestion: {question}"
                )

            if not answer or answer.startswith("LLM Error:"):
                st.error("Could not get an answer. Please try again.")
            else:
                st.markdown(answer)