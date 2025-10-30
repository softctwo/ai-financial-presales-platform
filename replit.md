# Financial Regulatory AI Multi-Agent Platform

## Overview

An intelligent collaboration platform designed for financial regulatory consulting teams. The system uses multiple AI agents to automate and streamline the process of analyzing client requirements, designing solutions, estimating costs, and generating project documentation for financial regulatory compliance projects (banking, insurance, securities supervision).

**Primary Purpose**: Transform manual consulting workflows into AI-assisted multi-agent collaboration, significantly improving efficiency in regulatory compliance consulting.

**Core Functionality**:
- Client requirement intake and automated business analysis
- AI-powered solution design and technical architecture
- Intelligent cost estimation with ROI analysis
- Automated document generation (proposals, technical specs, project plans)
- Real-time agent collaboration monitoring
- Knowledge base for regulatory policies and best practices

**Current Status**: ✅ End-to-end workflow operational with full feature set + real-time updates + file upload + Word export + complete system management
- Requirements submission → Agent collaboration → Real-time progress monitoring → Document export is fully functional
- **6 AI agents** implemented: Market Intelligence, Business Analyst, Solution Designer, Cost Estimator, Project Manager, Document Generator
- Frontend-backend integration complete with **WebSocket real-time updates**
- Dashboard with project overview and statistics
- Knowledge base management for regulatory policies and best practices
- Document export in **JSON, Markdown, and Word (.docx)** formats
- **Object storage integration** for file uploads and document storage (fully implemented with UI)
- **Word document generation**: Automatically generates professional Word documents from agent outputs
- **System Management** (fully implemented):
  - **AI Model Management**: Complete CRUD + set default model (8 providers supported)
  - **System Settings Management**: Create, edit, delete configuration parameters (categories: general, ai, notification, security)
  - **Audit Logs**: View system operation history with detailed tracking
  - **User Management Backend**: Complete CRUD API + role assignment (bcrypt password encryption)
- **Multi-model support**: Configurable AI providers (Gemini 2.5 Pro, Kimi K2, GLM-4.6, Minimax, DeepSeek, Kat-coder, Longcat, OpenRouter)
- **Navigation improvements**: All pages have return buttons to Dashboard

## User Preferences

Preferred communication style: Simple, everyday language (Chinese).
AI Model: DeepSeek (required) - all agents use DeepSeek API, not Anthropic/OpenAI.

## System Architecture

### Frontend Architecture

**Framework**: React 18+ with TypeScript in SPA architecture

**UI Component System**:
- **Design System**: Shadcn/ui components based on Radix UI primitives
- **Styling**: Tailwind CSS with custom Material Design-inspired theme
- **Design Philosophy**: Information-dense enterprise UI optimized for professional workflows
- **Theme Support**: Light/dark mode with HSL-based color system
- **Typography**: Inter font family for UI, JetBrains Mono for code/data

**State Management**:
- **Query Layer**: TanStack Query (React Query) for server state
- **Form Handling**: React Hook Form with Zod validation
- **Routing**: Wouter (lightweight client-side routing)
- `/` or `/dashboard` - Dashboard with project overview and statistics
- `/requirements` - Create new project and submit requirements
- `/project/:id` - View project progress with real-time agent collaboration monitoring
- `/knowledge` - Browse and search regulatory knowledge base
- `/agents` - Agent showcase (example/demo)
- `/admin` - System management (AI models, settings, audit logs)

**Key Pages**:
1. **Dashboard** (`client/src/pages/Dashboard.tsx`)
   - Project overview cards with real-time status
   - Project statistics (total, running, completed)
   - Quick filters (all, running, completed, failed)
   - Quick actions (create project, browse knowledge)

2. **Requirements Form** (`client/src/pages/Requirements.tsx`)
   - Client requirement intake form
   - **File upload component** with progress tracking
   - Tag management for categorization
   - Returns to Dashboard button

3. **Project Progress** (`client/src/pages/ProjectProgress.tsx`)
   - Real-time agent collaboration monitoring via WebSocket
   - Progress tracking for all 6 agents
   - Agent output visualization
   - Document export in multiple formats:
     - **JSON**: Raw data export for programmatic processing
     - **Markdown**: Human-readable formatted text
     - **Word (.docx)**: Professional document with title page, sections, and formatting
   - Returns to Dashboard button

4. **Knowledge Base** (`client/src/pages/KnowledgeBase.tsx`)
   - Search and filter by type/category
   - Browse regulatory policies, best practices, templates, case studies
   - Add new knowledge entries (UI complete)
   - Returns to Dashboard button

5. **System Management** (`client/src/pages/SystemAdmin.tsx`)
   - **AI Model Management Tab**: Configure and manage AI model providers
     - Add/delete AI models with provider selection (8 providers supported)
     - Set default AI model for agent workflows
     - Configure model parameters (API endpoint, model name, max tokens, temperature)
     - Safety: Cannot delete the current default model
   - **System Settings Tab**: Manage system configuration parameters
     - Create, edit, delete configuration parameters
     - Support for categories (general, ai, notification, security)
     - Support for data types (string, number, boolean, json)
     - Full CRUD operations with dialogs
   - **Audit Logs Tab**: View system operation audit trail
     - Display all system operations with detailed tracking
     - Show operation status (success/failure), action type, resource
     - Display user information and timestamp in Chinese format
   - Quick access from Dashboard

**Key Components**:
- **FileUpload** (`client/src/components/FileUpload.tsx`)
  - Handles file selection, upload to object storage, progress tracking
  - Supports multiple files with size validation (10MB limit)
  - Displays upload status with visual feedback
  - Integrates with object storage API endpoints

**Key Design Decisions**:
- Chose Shadcn/ui over pre-built component libraries for maximum customization and consistency
- Material Design principles provide familiarity for enterprise users while maintaining professional credibility
- Tailwind utility-first approach enables rapid UI iteration while maintaining design system consistency
- Consistent navigation: All major pages include "返回仪表板" buttons for easy navigation

### Backend Architecture

**Runtime**: Node.js with Express.js

**API Design**: RESTful HTTP endpoints + WebSocket
- `/api/projects` - Project CRUD and orchestration
- `/api/projects/:id` - Get project details with requirement and agent tasks (includes `documentUrl`)
- `/api/projects/:id/start` - Trigger multi-agent workflow
- `/api/knowledge` - Knowledge base CRUD operations
- `/api/objects/upload` - Get presigned URL for file upload
- `/api/documents` - Set ACL policy for uploaded documents
- `/objects/:objectPath(*)` - Download uploaded files and Word documents (with ACL enforcement)
- `/api/admin/models` - AI model configuration CRUD (create, read, update, delete, set default)
- `/api/admin/settings` - System settings management (create, read, update, delete)
- `/api/admin/audit-logs` - Audit log queries with filtering
- `/api/admin/users` - User management CRUD (create, read, update, delete)
- `/api/admin/users/:id/roles` - User role assignment and removal
- `/api/admin/roles` - Role management queries
- `/ws?projectId=<id>` - WebSocket connection for real-time project updates
- Real-time progress tracking via WebSocket broadcasts

**Word Document Generation** (`server/utils/documentGenerator.ts`):
- Generates professional Word documents from agent outputs
- Document structure:
  - Title page with project name, client, and generation date
  - Table of contents
  - Dedicated section for each agent's analysis
  - Formatted headings, paragraphs, and summaries
  - Automatic content organization
- Uses `docx` library for .docx generation
- Uploaded to object storage upon completion

**Agent System Architecture**:

**Multi-Agent Pattern**: Sequential workflow with dependency management (6 agents)
1. **Market Intelligence Agent**: Analyzes industry trends, competitive landscape, regulatory environment
2. **Business Analyst Agent**: Analyzes client requirements, identifies compliance risks and functional needs
3. **Solution Designer Agent**: Creates technical architecture based on business analysis and market insights
4. **Cost Estimator Agent**: Calculates project costs, ROI, and resource requirements
5. **Project Manager Agent**: Generates project plan, milestones, risk management, and resource allocation
6. **Document Generator Agent**: Produces deliverable documents (proposals, specs, plans) from all prior outputs

**Agent Implementation**:
- Each agent is a standalone TypeScript class with dedicated responsibility
- Agents use AI provider abstraction layer (currently DeepSeek, extensible to OpenAI/Anthropic/etc)
- Structured input/output contracts with TypeScript interfaces
- Prompt engineering embedded in agent system prompts
- **Automatic Word document generation** after all agents complete:
  - Collects outputs from all 6 agents
  - Generates structured Word document using `docx` library
  - Uploads to object storage with public access
  - Provides download link in project progress page

**AI Provider Layer**:
- **Factory Pattern**: `AIProviderFactory` enables swapping AI backends
- **Abstraction**: `AIProvider` base class with `chat()` and `chatStream()` methods
- **Current Provider**: DeepSeek API (cost-effective Chinese LLM)
- **Extensibility**: Designed to support OpenAI, Anthropic, Google Gemini, Zhipu, Kimi, MiniMax

**Key Architectural Decisions**:
- Express chosen for simplicity and ecosystem maturity over newer frameworks
- Sequential agent workflow ensures output quality through staged refinement
- AI provider abstraction prevents vendor lock-in and enables A/B testing
- **WebSocket-based real-time updates** for instant progress notifications
- **Object storage integration** with ACL-based access control for file security
- Lazy initialization of object storage to allow graceful degradation when unconfigured

### Data Layer

**ORM**: Drizzle ORM with PostgreSQL dialect

**Database Schema**:

**Core Tables**:
1. **projects** - Client project metadata (name, client, industry, regulatory type, status)
2. **requirements** - Detailed requirement descriptions with budget/timeline/documents
3. **agentTasks** - Individual agent execution tracking (status, progress, dependencies)
4. **taskOutputs** - Agent execution results (JSON output storage)
5. **knowledgeBase** - Regulatory policies, templates, best practices

**Relationships**:
- One-to-One: Project → Requirement
- One-to-Many: Project → AgentTasks → TaskOutputs
- Agent tasks support dependency chains via `dependsOn` field

**Schema Design Decisions**:
- Drizzle chosen for type-safe schema-first approach and lightweight footprint
- JSON columns for flexible agent output storage (accommodates evolving AI responses)
- Status tracking at both project and agent-task levels for granular monitoring
- Tag-based knowledge base organization for flexible categorization

### Data Storage

**Database**: PostgreSQL via Neon serverless (WebSocket-based connection)

**Connection Pattern**:
- Connection pooling via `@neondatabase/serverless`
- WebSocket-based connections for serverless compatibility
- Database URL from environment variable

**Key Decisions**:
- Neon serverless PostgreSQL enables zero-config deployment on Replit
- WebSocket connections avoid cold-start issues in serverless environments
- PostgreSQL chosen for ACID compliance and JSON support

## External Dependencies

### AI Services
- **DeepSeek API**: Primary LLM provider for agent intelligence
  - API key required via `DEEPSEEK_API_KEY` environment variable
  - Used for: business analysis, solution design, cost estimation, document generation
  - Chosen for: cost-effectiveness, Chinese language support, strong reasoning capabilities

### Database
- **Neon Serverless PostgreSQL**: Primary data store
  - Connection via `DATABASE_URL` environment variable
  - WebSocket-based connection protocol
  - Managed via Drizzle Kit migrations

### Frontend Libraries
- **Radix UI**: Unstyled accessible component primitives (dialogs, dropdowns, tabs, etc.)
- **Recharts**: Data visualization for cost breakdowns and analytics
- **React Hook Form + Zod**: Type-safe form validation
- **date-fns**: Date manipulation utilities
- **Lucide React**: Icon system

### Build & Development
- **Vite**: Frontend build tool and dev server
- **esbuild**: Backend bundling for production
- **TypeScript**: Type safety across entire stack
- **Tailwind CSS**: Utility-first styling

### Development Tools
- **Replit Integration**: Development banner, runtime error overlay, cartographer
- **PostCSS + Autoprefixer**: CSS processing pipeline