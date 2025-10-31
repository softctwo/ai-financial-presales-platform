# 智能金融售前辅助平台 (AI-Powered Financial Pre-sales Platform)

## Overview

An intelligent collaboration platform designed for financial pre-sales teams. It automates and streamlines the analysis of client requirements, solution design, cost estimation, and documentation generation for financial regulatory compliance projects (banking, insurance, securities supervision). The platform transforms manual consulting workflows into AI-assisted multi-agent collaboration, significantly improving efficiency.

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

### October 31, 2025 - Iteration Button Bugfix
**问题**：用户点击"迭代优化"按钮失败，按钮无响应

**根本原因**：
1. **API调用参数错误**：ProjectProgress.tsx第41-43行，`apiRequest`参数顺序错误
   - 错误写法：`apiRequest(url, {method: "POST"})`
   - apiRequest签名：`apiRequest(method: string, url: string, data?: unknown)`
2. **TypeScript类型错误**：多处使用`data`对象时缺少类型断言，导致17个LSP错误

**修复方案**：
- 修正API调用：`apiRequest("POST", `/api/tasks/${taskId}/iterate`)`（第44行）
- 添加类型断言：在3处使用data的地方添加`as any`类型断言（第156、258、272行）

**测试结果**：
- LSP错误：17个 → 0个
- API测试：返回200 OK，`{"success":true,"message":"智能体迭代任务已启动"}`
- 数据库验证：任务状态成功从`completed`变为`running`

### October 31, 2025 - Word Export Bugfix
**问题**：用户点击"导出Word"按钮后，弹出框显示"not found"（404错误）

**根本原因**：
1. documentUrl生成时使用了`encodeURIComponent()`对整个路径进行URL编码，导致`/`被编码成`%2F`
2. documentUrl包含了完整的bucket路径，但`getObjectEntityFile`方法会自动添加`PRIVATE_OBJECT_DIR`前缀，导致路径重复拼接

**修复方案**：
- routes.ts第1169行：移除URL编码，documentUrl只包含相对路径（`/objects/documents/project-x-xxx.docx`）
- `getObjectEntityFile`自动处理PRIVATE_OBJECT_DIR前缀拼接
- 更新数据库中现有的错误URL格式

**测试结果**：curl测试成功返回200 OK，文件下载正常

### October 31, 2025 - Agent Iteration & Document Details Features
1. **智能体迭代优化功能**
   - **后端API**: POST /api/tasks/:id/iterate - 重新执行单个智能体任务
   - **runSingleAgent函数**: 复用现有智能体编排逻辑，只执行指定智能体
   - **deleteTaskOutputs方法**: 清除旧输出记录
   - **并发控制**: 检查任务状态（running/pending时拒绝请求），防止重复执行
   - **前端集成**: ProjectProgress.tsx中的迭代优化按钮，带loading状态和错误处理
   - **已知限制**: 存在小概率race condition（并发请求可能绕过状态检查），可通过数据库事务优化

2. **RAG文档详情API**
   - **API端点**: GET /api/rag/documents/:id/details
   - **返回数据**: 文档元数据、分块列表（含向量）、统计信息（总块数、平均块长度）
   - **错误处理**: 404处理不存在的文档，500处理服务器错误

3. **UI优化**
   - 移除Header组件中的系统名称（避免与侧边栏重复）
   - 移除Dashboard页面顶部的重复标题
   - 保持左侧菜单顶部的系统名称和图标

### October 31, 2025 - RAG Knowledge Base Implementation & System Rebranding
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
     - POST /api/rag/query - Semantic search with answer generation
     - POST /api/rag/feedback - User feedback on query results
     - GET /api/rag/documents - List all knowledge documents
     - DELETE /api/rag/documents/:id - Delete document and chunks
   - **Storage Layer**: Added 10 methods for document/chunk/query/feedback CRUD operations
   - **File Type Handling**: Fixed MIME type to extension mapping for reliable uploads
   - **Query Service**: Vector similarity search + semantic reranking + AI answer generation

2. **RAG Knowledge Frontend (RagKnowledge.tsx)**
   - Document upload interface with metadata form
   - Document list with status tracking (processing/completed/failed)
   - Delete document functionality
   - Intelligent Q&A dialog with source citation
   - Statistics dashboard (total docs, completed, processing, failed)

3. **System Rebranding**
   - Changed system name from "智能监管咨询协作平台" to "智能金融售前辅助平台"
   - Updated English name to "AI-Powered Financial Pre-sales Platform"
   - Updated all page headers and navigation to reflect new branding

4. **UI/UX Improvements**
   - **Display Optimization**: Added Chinese label mapping for industry types, regulatory types, budgets, timelines
   - **Regulatory Type Update**: Changed "cbrc" to "国家金融监管总局监管报送"
   - **AI Model Provider Display**: Show real company names (Google, Moonshot AI, etc.) instead of model IDs
   - **Layout Enhancement**: Integrated Shadcn Sidebar with navigation for dashboard, requirements, knowledge, admin

5. **Previous Session Features (Retained)**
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