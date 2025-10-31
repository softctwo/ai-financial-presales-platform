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

### October 31, 2025 - Enhanced AI Model Management & Export Features
1. **AI Model API Key Configuration**
   - Added optional `apiKey` field to AI model configuration (schema + database)
   - Implemented secure display with masking (shows ***...末4位)
   - Updated SystemAdmin UI with password-type input field
   - Displays "已配置" or "使用环境变量" status in model cards

2. **Market Intelligence Agent Optimization**
   - Enhanced prompt to analyze markets based on specific project requirements
   - Added `requirementDescription` parameter to agent interface
   - Updated system prompt to emphasize requirement-driven research
   - Modified routes to pass `requirement.description` to agent

3. **Export Interface Improvements**
   - Unified export button group (JSON, Markdown, Word side-by-side)
   - Created `convertJsonToMarkdown` helper function
   - Fixed Markdown export to show human-readable formatted text instead of JSON code blocks
   - Moved Word export button to main export group

4. **Agent Output Viewing Enhancements**
   - Replaced `<details>` tags with interactive buttons
   - Added dual viewing modes: "查看JSON详情" and "查看Markdown详情"
   - Implemented Dialog component for formatted content display
   - JSON format shows in `<pre>` tags, Markdown renders with HTML formatting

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