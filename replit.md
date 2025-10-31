# Financial Regulatory AI Multi-Agent Platform

## Overview

An intelligent collaboration platform designed for financial regulatory consulting teams. It automates and streamlines the analysis of client requirements, solution design, cost estimation, and documentation generation for financial regulatory compliance projects (banking, insurance, securities supervision). The platform transforms manual consulting workflows into AI-assisted multi-agent collaboration, significantly improving efficiency.

**Core Functionality**:
- Automated client requirement intake and business analysis.
- AI-powered solution design and technical architecture.
- Intelligent cost estimation with ROI analysis.
- Automated document generation (proposals, technical specs, project plans) in JSON, Markdown, and Word formats.
- Real-time agent collaboration monitoring.
- Comprehensive knowledge base for regulatory policies and best practices.
- System management for AI models, settings, audit logs, and user management.
- Object storage integration for file uploads and document storage.

## Recent Changes

### October 31, 2025 - RAG Knowledge Base Implementation & UI Enhancements
1. **RAG (Retrieval-Augmented Generation) Knowledge Base**
   - **Database Layer**: Enabled pgvector extension for vector similarity search
   - **Schema**: Added 4 new tables (knowledge_documents, knowledge_chunks, rag_queries, rag_feedback)
   - **Document Processing**: 
     - Created DocumentProcessor service supporting PDF, Word, TXT files
     - Text chunking with overlap (default 1000 chars, 200 overlap)
     - Chinese-aware token counting and sentence splitting
   - **Embedding Service**: 
     - Integration with DeepSeek embedding API (1536-dim vectors)
     - Batch processing with rate limiting
   - **API Endpoints**:
     - POST /api/rag/documents/upload - Upload and process documents asynchronously
     - GET /api/rag/documents - List all knowledge documents
     - DELETE /api/rag/documents/:id - Delete document and chunks
   - **Storage Layer**: Added 6 methods for document/chunk CRUD operations
   - **File Type Handling**: Fixed MIME type to extension mapping for reliable uploads

2. **UI/UX Improvements**
   - **Display Optimization**: Added Chinese label mapping for industry types, regulatory types, budgets, timelines
   - **Regulatory Type Update**: Changed "cbrc" to "国家金融监管总局监管报送"
   - **AI Model Provider Display**: Show real company names (Google, Moonshot AI, etc.) instead of model IDs
   - **Layout Enhancement**: Integrated Shadcn Sidebar with navigation for dashboard, requirements, knowledge, admin

3. **Previous Session Features (Retained)**
   - AI Model API Key Configuration
   - Market Intelligence Agent Optimization
   - Export Interface Improvements (JSON, Markdown, Word)
   - Agent Output Viewing with Dialog components

## User Preferences

Preferred communication style: Simple, everyday language (Chinese).
AI Model: DeepSeek (required) - all agents use DeepSeek API, not Anthropic/OpenAI.

## System Architecture

### Frontend Architecture
- **Framework**: React 18+ with TypeScript (SPA).
- **UI Component System**: Shadcn/ui (Radix UI based) with Tailwind CSS, following a Material Design-inspired, information-dense enterprise UI philosophy. Supports light/dark mode and uses Inter/JetBrains Mono fonts.
- **State Management**: TanStack Query for server state, React Hook Form with Zod for forms, Wouter for routing.
- **Key Pages**: Dashboard, Requirements Form (with file upload), Project Progress (real-time updates, agent output visualization, multi-format export), Knowledge Base, System Management (AI Model, Settings, Audit Logs, User management).
- **Design Decisions**: Emphasis on customization, consistency, rapid UI iteration, and intuitive navigation.

### Backend Architecture
- **Runtime**: Node.js with Express.js.
- **API Design**: RESTful HTTP endpoints for project management, knowledge base, file uploads, document operations, and admin functionalities (AI models, settings, audit, users). WebSocket for real-time project updates.
- **Agent System**: A sequential workflow of 6 specialized AI agents (Market Intelligence, Business Analyst, Solution Designer, Cost Estimator, Project Manager, Document Generator). Each agent is a TypeScript class utilizing an abstract AI provider layer.
- **AI Provider Layer**: Factory Pattern for `AIProvider` abstraction, currently using DeepSeek API, designed for extensibility (OpenAI, Anthropic, etc.).
- **Document Generation**: Automated Word document generation (`docx` library) from agent outputs, uploaded to object storage.
- **Key Architectural Decisions**: Express for simplicity, sequential agent workflow for quality, AI provider abstraction for flexibility, WebSocket for real-time updates, object storage with ACL for file security.

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect.
- **Database Schema**: `projects`, `requirements`, `agentTasks`, `taskOutputs`, `knowledgeBase`. Designed with JSON columns for flexible AI output storage and detailed status tracking.
- **Data Storage**: PostgreSQL via Neon serverless (WebSocket-based connection) for ACID compliance and JSON support.

## External Dependencies

### AI Services
- **DeepSeek API**: Primary LLM provider for all agent intelligence, configured via `DEEPSEEK_API_KEY`.

### Database
- **Neon Serverless PostgreSQL**: Main data store, connected via `DATABASE_URL`.

### Frontend Libraries
- **Radix UI**: Accessible UI primitives.
- **Recharts**: Data visualization.
- **React Hook Form + Zod**: Form validation.
- **date-fns**: Date utilities.
- **Lucide React**: Icons.

### Build & Development
- **Vite**: Frontend build tool.
- **esbuild**: Backend bundling.
- **TypeScript**: Type safety.
- **Tailwind CSS**: Styling.