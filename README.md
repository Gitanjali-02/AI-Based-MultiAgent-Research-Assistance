# SmartResearch AI – Multi-Agent Research Assistant

## 📌 About the Project

SmartResearch AI is an AI-based research assistant that helps users make the research process easier and faster.

The main idea of this project is to use multiple AI agents to perform different research tasks such as planning, searching for information, writing content, checking facts, improving reports, and generating summaries.

Instead of doing all these tasks manually, our system coordinates different agents to complete the research workflow and generate an organized research report.

We have also used RAG and FAISS to store and retrieve relevant research information, which helps users ask questions about their research.

## 🎯 Objectives

- To reduce the time required for manual research.
- To collect useful information from different web sources.
- To generate well-organized research reports.
- To improve content using different AI agents.
- To check important facts in the generated content.
- To generate short summaries of research reports.
- To allow users to ask questions about their research.

## ✨ Features

- **Multi-Agent System:** Different AI agents perform different research tasks.
- **Web Search:** Uses SerpAPI to search for relevant information.
- **Research Planning:** Plans the research topic and prepares search queries.
- **Content Generation:** Generates structured research content.
- **Content Improvement:** Reviews and improves the generated content.
- **Fact Verification:** Checks important information in the report.
- **Text Summarization:** Uses T5 to generate executive summaries.
- **RAG-Based Q&A:** Allows users to ask questions using stored research information.
- **FAISS Memory:** Stores and retrieves information using vector similarity search.
- **PDF Generation:** Helps generate research reports in PDF format.
- **User Authentication:** Supports user registration and login.
- **Research Dashboard:** Provides a workspace to manage research activities.

## 🤖 AI Agents Used

Our project uses different agents, and each agent has a specific responsibility.

### 1. Planner Agent
- Understands the research topic.
- Creates a research plan.
- Generates search queries.

### 2. Research Agent
- Searches for relevant information using SerpAPI.
- Collects information from different web sources.

### 3. Writer Agent
- Uses the collected information to prepare research content.
- Organizes the content into proper sections.

### 4. Critic Agent
- Reviews the generated content.
- Finds missing information and suggests improvements.

### 5. Improver Agent
- Improves the content based on the critic's feedback.
- Makes the report clearer and more complete.

### 6. Verifier Agent
- Checks important facts and information.
- Helps improve the reliability of the research report.

### 7. Summarizer Agent
- Uses the T5 model to generate a short summary.
- Highlights the main points of the research.

### 8. Research Assistant (RAG)
- Retrieves relevant information from FAISS memory.
- Answers questions based on the available research context.

## 🏗️ How Our System Works

The research process follows these steps:

1. The user enters a research topic.
2. The Planner Agent prepares the research plan.
3. The Research Agent collects information using web search.
4. The collected information is stored in memory.
5. The Writer Agent prepares the research content.
6. The Critic Agent reviews the content.
7. The Improver Agent makes necessary improvements.
8. The Verifier Agent checks important information.
9. The Summarizer Agent generates an executive summary.
10. The final research report can be generated as a PDF.
11. Users can ask questions about the research using the RAG-based assistant.

## 🧩 RAG and FAISS

We have used Retrieval-Augmented Generation (RAG) to retrieve relevant information before generating answers.

The process works as follows:

1. Research content is divided into smaller chunks.
2. Sentence Transformers convert the text into embeddings.
3. FAISS stores these embeddings.
4. When a user asks a question, the system searches for similar information.
5. The retrieved information is used to generate an answer.

**Embedding Model:** all-MiniLM-L6-v2

**Vector Database:** FAISS

## 🛠️ Technologies Used

| Area | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Frontend Tool | Vite |
| Backend | Python, FastAPI |
| Database | MongoDB |
| AI Model | Llama 3 8B Instruct |
| LLM Integration | OpenRouter |
| Summarization | T5 Transformer |
| Web Search | SerpAPI |
| Vector Database | FAISS |
| Embeddings | Sentence Transformers |
| Other Libraries | NumPy, Requests, Python-dotenv |

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Gitanjali-02/AI-Based-MultiAgent-Research-Assistance.git
```

```bash
cd AI-Based-MultiAgent-Research-Assistance
```

### 2. Frontend Setup

Go to the frontend folder:

```bash
cd my-login-ui
```

Install the required packages:

```bash
npm install
```

Run the frontend:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

### 3. Backend Setup

Open another terminal and go to the backend folder where `api.py` and `requirements.txt` are available.

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the backend:

```bash
uvicorn api:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

### 4. API Keys Configuration

Create a `.env` file in the backend folder:

```env
OPENROUTER_API_KEY=your_api_key
SERPAPI_API_KEY=your_api_key
```

Replace the sample values with your actual API keys. Do not upload the `.env` file to GitHub.

### 5. MongoDB Setup

Make sure MongoDB is running.

Example connection string:

```text
mongodb://localhost:27017/
```

Database name:

`SmartResearchAI`

## 📈 Advantages

- Makes the research process easier.
- Saves time by automating research tasks.
- Collects information from web sources.
- Uses multiple agents for better content generation.
- Helps improve and verify research reports.
- Supports semantic search using FAISS.
- Allows users to interact with research content.
- Generates PDF research reports.

## 🔮 Future Enhancements

In the future, we would like to improve our project by adding:

- Integration with research websites like ArXiv and PubMed.
- Automatic citation generation.
- Support for multiple languages.
- Better search and information retrieval.
- Cloud deployment.
- More AI agents for additional research tasks.
- Improved research analytics.

## 👩‍💻 Authors

This project is developed by:

- **Gitanjali Ghavate**
- **Harshada Bhongale**

## 📄 Note

This project is developed as part of our academic work. We are continuously working on improving its features and functionality.