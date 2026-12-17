# SyntaxIQ — AI-Powered Code Intelligence Platform

**Understand your codebase. Search smarter. Build faster.**

SyntaxIQ is an AI-powered code intelligence platform that transforms GitHub repositories into searchable, context-aware knowledge bases. It helps developers understand complex codebases, discover relevant code, explore relationships between components, and get AI-powered answers grounded in their actual source code.

Instead of manually navigating hundreds of files, developers can connect a GitHub repository and interact with their codebase using intelligent search and an AI coding assistant.

---

## 🚀 Key Features

### 1. GitHub Repository Integration
- Connect and import GitHub repositories.
- Support for repository indexing and source-code analysis.
- Retrieve and process relevant project files.
- Manage connected repositories through a centralized dashboard.

### 2. AI-Powered Code Intelligence
- Ask natural-language questions about your codebase.
- Get context-aware answers based on indexed source code.
- Explore code relationships and implementation details.
- Receive relevant source references to understand AI-generated answers.

### 3. Semantic Code Search
- Search code using natural-language queries.
- Find relevant code based on semantic meaning rather than exact keyword matching.
- Retrieve contextually relevant code chunks.
- Improve search relevance through ranking and retrieval mechanisms.

### 4. Intelligent Repository Indexing
- Automatically process repository files.
- Split source code into manageable chunks.
- Generate vector embeddings for semantic retrieval.
- Store indexed code and metadata in PostgreSQL with pgvector.
- Track indexing status and repository processing progress.

### 5. AI Model Flexibility
- Google Gemini integration for AI-powered generation and embeddings.
- Ollama integration for local model inference.
- Configurable embedding providers.
- Support for local AI workflows without depending entirely on external AI APIs.

### 6. Authentication & Security
- Firebase Authentication.
- Firebase Admin SDK for backend authentication verification.
- Protected application routes.
- Environment-based configuration.
- Security-focused request validation and error handling.

### 7. Modern User Interface
- React-based interactive dashboard.
- Repository management interface.
- AI assistant workspace.
- Dedicated code search and intelligence pages.
- Dark and light themes.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Vector Search | pgvector |
| ORM / Migrations | Drizzle ORM |
| Authentication | Firebase Authentication |
| AI Integration | Google Gemini |
| Local AI | Ollama |
| Embeddings | Gemini Embeddings, Nomic Embed Text |
| Version Control | Git, GitHub |

---

## 🏗️ System Architecture

SyntaxIQ follows a modular full-stack architecture.

```text
                 ┌──────────────────────┐
                 │      Developer       │
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │    React Frontend    │
                 │   TypeScript + Vite  │
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │    Express Backend  │
                 │      Node.js        │
                 └──────────┬───────────┘
                            │
              ┌─────────────┼─────────────┐
              │             │             │
              ▼             ▼             ▼
        ┌──────────┐  ┌───────────┐  ┌───────────┐
        │ Firebase │  │ PostgreSQL│  │ AI Models │
        │   Auth   │  │ + pgvector│  │ Gemini /  │
        │          │  │           │  │  Ollama   │
        └──────────┘  └───────────┘  └───────────┘
                            ▲
                            │
                 ┌──────────┴───────────┐
                 │  Indexing Pipeline   │
                 │                      │
                 │ GitHub → File Parsing│
                 │ → Chunking → Embedding│
                 │ → Vector Storage     │
                 └──────────────────────┘
```

---

## 📂 Project Structure

```text
SyntaxIQ/
│
├── SyntaxIQ-Backend/
│   ├── docs/
│   │   ├── API.md
│   │   ├── ARCHITECTURE.md
│   │   ├── FIREBASE_AUTH_SETUP.md
│   │   └── SECURITY.md
│   │
│   └── server/
│       ├── drizzle/
│       ├── src/
│       │   ├── config/
│       │   ├── controllers/
│       │   ├── db/
│       │   ├── middleware/
│       │   ├── routes/
│       │   ├── services/
│       │   │   ├── ai/
│       │   │   ├── github/
│       │   │   ├── indexing/
│       │   │   ├── search/
│       │   │   └── security/
│       │   └── validators/
│       ├── tests/
│       ├── .env.example
│       └── package.json
│
├── SyntaxIQ-Frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   └── pages/
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

Follow these instructions to run SyntaxIQ locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS recommended)
- npm
- PostgreSQL with pgvector extension
- Firebase project
- Git
- Ollama (if using local AI models)

### 1. Clone the Repository

```bash
git clone https://github.com/Kushagrasaxena07/SyntaxIQ.git
cd SyntaxIQ
```

### 2. Backend Setup

Navigate to the backend server:

```bash
cd SyntaxIQ-Backend/server
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
copy .env.example .env
```

Configure the required environment variables in `.env`.

### 3. Database Configuration

Configure your PostgreSQL database and enable pgvector.

Set your database connection string:

```env
DATABASE_URL=your_postgresql_connection_string
DATABASE_SSL=true
```

Configure the remaining database settings according to your environment.

Apply the database migrations using the migration commands defined in the backend package scripts.

### 4. Firebase Configuration

Create a Firebase project and configure Firebase Authentication.

Set the required backend credentials:

```env
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
REQUIRE_VERIFIED_EMAIL=true
```

Place your Firebase service account JSON file inside the backend server directory.

Configure the Firebase web application credentials in the frontend environment file.

### 5. AI Configuration

SyntaxIQ supports cloud-based and local AI integrations.

**Option A: Google Gemini**

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
EMBEDDING_PROVIDER=gemini
```

**Option B: Ollama (Local AI)**

```env
OLLAMA_URL=http://localhost:11434
OLLAMA_GENERATION_MODEL=qwen2.5:3b
OLLAMA_EMBEDDING_MODEL=nomic-embed-text
EMBEDDING_PROVIDER=ollama
```

For Ollama, download the required models:

```bash
ollama pull qwen2.5:3b
ollama pull nomic-embed-text
```

### 6. Start the Backend

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

### 7. Frontend Setup

Open another terminal:

```bash
cd SyntaxIQ/SyntaxIQ-Frontend
```

Install dependencies:

```bash
npm install
```

Create the frontend environment file:

```bash
copy .env.example .env
```

Configure:

```env
VITE_API_URL=http://localhost:5000/api

VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
```

Start the frontend:

```bash
npm run dev
```

The Vite development server will display its local URL in the terminal.

---

## 🔄 How SyntaxIQ Works

The core workflow consists of the following stages:

**1. Repository Connection**

The developer connects a GitHub repository to SyntaxIQ.

**2. File Collection**

The backend retrieves eligible source files from the connected repository.

**3. Code Chunking**

Source files are divided into smaller, meaningful chunks for efficient processing and retrieval.

**4. Embedding Generation**

The selected embedding provider converts code chunks into numerical vector representations.

**5. Vector Storage**

Generated embeddings and associated metadata are stored in PostgreSQL using pgvector.

**6. Semantic Retrieval**

When a developer submits a query, SyntaxIQ retrieves relevant code chunks using semantic similarity and ranking mechanisms.

**7. AI-Powered Response**

The retrieved context is passed to the AI generation layer to produce context-aware answers.

---

## 🔐 Environment Variables & Security

SyntaxIQ uses separate environment configurations for the frontend and backend.

- Backend configuration: `SyntaxIQ-Backend/server/.env`
- Frontend configuration: `SyntaxIQ-Frontend/.env`

Example configuration files are provided in the repository.

**Important security practices:**
- Never commit `.env` files.
- Never expose Firebase service account credentials.
- Never expose private GitHub tokens or Gemini API keys.
- Configure production environment variables securely.
- Use restricted permissions for external services.

---

## 🧪 Testing

The backend includes automated tests for important application components, including:

- AI generation and prompting
- Code chunking
- Embedding providers
- GitHub URL validation
- Indexing concurrency
- Authentication middleware
- Search and retrieval
- Security and request validation

Run the test command defined in the backend package scripts.

---

## 🔮 Future Enhancements

- Support for additional programming languages and repository providers.
- Advanced code dependency and relationship visualization.
- Improved incremental indexing.
- More sophisticated code understanding and retrieval.
- Collaborative repository intelligence.
- Advanced debugging and code recommendation capabilities.
- Enhanced indexing performance for large repositories.

---

## 👨‍💻 Author

**Kushagra Saxena**

B.Tech — Computer Science and Engineering

GitHub: [@Kushagrasaxena07](https://github.com/Kushagrasaxena07)

Project Repository: [SyntaxIQ](https://github.com/Kushagrasaxena07/SyntaxIQ)

---

## ⭐ Support

If you find SyntaxIQ interesting, consider giving the repository a star ⭐ on GitHub.

**SyntaxIQ — Turning Codebases into Knowledge.**
