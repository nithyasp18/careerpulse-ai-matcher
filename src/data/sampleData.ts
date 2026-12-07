export interface SampleCase {
  targetRole: string;
  jobDescription: string;
  resumeText: string;
}

export const SAMPLE_CASE: SampleCase = {
  targetRole: 'Senior AI/ML Engineer',
  jobDescription: `We are seeking a Senior AI/ML Engineer to architect and deploy production generative AI and machine learning systems at scale.

Responsibilities:
- Design, fine-tune, and evaluate LLM-powered applications using Python, PyTorch, and LangChain or custom agentic pipelines.
- Build low-latency inference services using FastAPI, Docker, and Kubernetes on GCP or AWS.
- Implement Retrieval-Augmented Generation (RAG) workflows with vector databases such as Pinecone, pgvector, or Qdrant.
- Establish automated ML evaluation harnesses, model monitoring, and CI/CD pipelines (MLOps).
- Collaborate closely with product engineers to integrate structured JSON outputs and streaming APIs into customer-facing web apps.

Required Qualifications:
- 4+ years of production software and ML engineering experience.
- Strong proficiency in Python, SQL, PyTorch, Hugging Face Transformers, and REST/gRPC API design.
- Hands-on experience with RAG, embeddings, prompt engineering, and LLM evaluation frameworks.
- Familiarity with Kubernetes, Terraform, and distributed GPU training or vLLM serving.`,
  resumeText: `PRIYA NAIR
San Francisco, CA | priya.nair@email.com | linkedin.com/in/priyanair-ml

SUMMARY
Machine Learning Engineer with 5 years of experience designing NLP pipelines, Retrieval-Augmented Generation (RAG) systems, and high-throughput Python backend services.

EXPERIENCE
Machine Learning Engineer — Northstar Analytics (2023 – Present)
- Architected an enterprise RAG knowledge assistant in Python and FastAPI serving 40,000+ weekly queries with 99.9% uptime.
- Fine-tuned transformer models with PyTorch and Hugging Face to improve domain classification F1 score by 14%.
- Built vector indexing pipelines using pgvector and PostgreSQL with hybrid semantic + BM25 retrieval.
- Containerized inference microservices with Docker and deployed to AWS ECS with automated GitHub Actions CI/CD.

Software Engineer, Data & ML — Horizon Cloud (2021 – 2023)
- Developed Python and SQL feature pipelines processing 25M daily events.
- Created REST APIs for real-time fraud scoring and collaborated with frontend teams on JSON schema contracts.
- Implemented offline evaluation suites and latency dashboards for model regressions.

EDUCATION
M.S. in Computer Science — University of Washington

SKILLS
Python, PyTorch, Hugging Face Transformers, FastAPI, SQL, PostgreSQL, pgvector, RAG, Prompt Engineering, Docker, AWS, GitHub Actions, REST APIs, Scikit-learn`,
};
