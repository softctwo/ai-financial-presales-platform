import { pgTable, text, serial, integer, timestamp, jsonb, boolean, doublePrecision, vector, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// 项目表
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  clientName: text("client_name").notNull(),
  industry: text("industry").notNull(),
  regulatoryType: text("regulatory_type").notNull(),
  status: text("status").notNull().default("pending"), // pending, analyzing, in_progress, completed, failed
  documentUrl: text("document_url"), // Word文档下载链接
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

// 需求表
export const requirements = pgTable("requirements", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: 'cascade' }),
  description: text("description").notNull(),
  budget: text("budget"),
  timeline: text("timeline"),
  tags: jsonb("tags").$type<string[]>().default([]),
  documents: jsonb("documents").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRequirementSchema = createInsertSchema(requirements).omit({
  id: true,
  createdAt: true,
});
export type InsertRequirement = z.infer<typeof insertRequirementSchema>;
export type Requirement = typeof requirements.$inferSelect;

// 智能体类型枚举
export const agentTypes = [
  "business_analyst",
  "solution_designer", 
  "cost_estimator",
  "document_generator",
  "project_manager",
  "market_intelligence"
] as const;

// 智能体任务表
export const agentTasks = pgTable("agent_tasks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: 'cascade' }),
  agentType: text("agent_type").notNull(), // business_analyst, solution_designer, cost_estimator, document_generator, project_manager, market_intelligence
  status: text("status").notNull().default("pending"), // pending, running, completed, failed
  progress: integer("progress").default(0),
  currentTask: text("current_task"),
  priority: integer("priority").default(0),
  dependsOn: jsonb("depends_on").$type<number[]>().default([]), // 依赖的其他任务ID
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAgentTaskSchema = createInsertSchema(agentTasks).omit({
  id: true,
  createdAt: true,
});
export type InsertAgentTask = z.infer<typeof insertAgentTaskSchema>;
export type AgentTask = typeof agentTasks.$inferSelect;

// 任务输出结果表
export const taskOutputs = pgTable("task_outputs", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").notNull().references(() => agentTasks.id, { onDelete: 'cascade' }),
  outputType: text("output_type").notNull(), // analysis, solution, cost_estimate, document, plan, intelligence
  content: jsonb("content").notNull(), // 灵活的JSON结构存储不同类型的输出
  summary: text("summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTaskOutputSchema = createInsertSchema(taskOutputs).omit({
  id: true,
  createdAt: true,
});
export type InsertTaskOutput = z.infer<typeof insertTaskOutputSchema>;
export type TaskOutput = typeof taskOutputs.$inferSelect;

// 知识库表
export const knowledgeBase = pgTable("knowledge_base", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(), // regulation, practice, template, case
  category: text("category").notNull(),
  description: text("description").notNull(),
  tags: jsonb("tags").$type<string[]>().default([]),
  content: text("content").notNull(),
  author: text("author"),
  fileUrl: text("file_url"),
  fileSize: text("file_size"),
  downloads: integer("downloads").default(0),
  rating: integer("rating").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertKnowledgeBaseSchema = createInsertSchema(knowledgeBase).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertKnowledgeBase = z.infer<typeof insertKnowledgeBaseSchema>;
export type KnowledgeBase = typeof knowledgeBase.$inferSelect;

// 用户表
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  status: text("status").notNull().default("active"), // active, inactive, locked
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// 角色表
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
});
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type Role = typeof roles.$inferSelect;

// 权限表
export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(), // project, knowledge, user, system
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPermissionSchema = createInsertSchema(permissions).omit({
  id: true,
  createdAt: true,
});
export type InsertPermission = z.infer<typeof insertPermissionSchema>;
export type Permission = typeof permissions.$inferSelect;

// 用户角色关联表
export const userRoles = pgTable("user_roles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserRoleSchema = createInsertSchema(userRoles).omit({
  id: true,
  createdAt: true,
});
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;

// 角色权限关联表
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: 'cascade' }),
  permissionId: integer("permission_id").notNull().references(() => permissions.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({
  id: true,
  createdAt: true,
});
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;

// AI模型配置表
export const aiModels = pgTable("ai_models", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(), // gemini, kimi, glm, minimax-cn, minimax-intl, deepseek, kat-coder, longcat, openrouter
  modelName: text("model_name").notNull(),
  displayName: text("display_name").notNull(),
  apiEndpoint: text("api_endpoint").notNull(),
  apiKey: text("api_key"), // API密钥，可选（某些模型可能不需要）
  isActive: boolean("is_active").default(true).notNull(),
  isDefault: boolean("is_default").default(false).notNull(),
  maxTokens: integer("max_tokens").default(8000),
  temperature: doublePrecision("temperature").default(0.7), // 0-2, 存储为浮点数
  config: jsonb("config").$type<Record<string, any>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAiModelSchema = createInsertSchema(aiModels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAiModel = z.infer<typeof insertAiModelSchema>;
export type AiModel = typeof aiModels.$inferSelect;

// 系统参数配置表
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  category: text("category").notNull(), // general, ai, notification, security
  dataType: text("data_type").notNull().default("string"), // string, number, boolean, json
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type SystemSetting = typeof systemSettings.$inferSelect;

// 审计日志表
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: 'set null' }),
  username: text("username"),
  action: text("action").notNull(), // create, update, delete, login, logout, etc.
  resource: text("resource").notNull(), // project, user, ai_model, etc.
  resourceId: text("resource_id"),
  details: jsonb("details").$type<Record<string, any>>().default({}),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  status: text("status").notNull().default("success"), // success, failure
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;

// RAG知识文档表 - 存储上传的文档元数据
export const knowledgeDocuments = pgTable("knowledge_documents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  filename: text("filename").notNull(),
  fileUrl: text("file_url").notNull(), // 对象存储URL
  fileType: text("file_type").notNull(), // pdf, docx, txt
  fileSize: integer("file_size").notNull(), // 字节
  category: text("category").notNull(), // 监管政策、最佳实践、案例模板等
  description: text("description"),
  tags: jsonb("tags").$type<string[]>().default([]),
  uploadedBy: text("uploaded_by"), // 上传用户
  status: text("status").notNull().default("processing"), // processing, completed, failed
  chunkCount: integer("chunk_count").default(0),
  processingError: text("processing_error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertKnowledgeDocumentSchema = createInsertSchema(knowledgeDocuments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertKnowledgeDocument = z.infer<typeof insertKnowledgeDocumentSchema>;
export type KnowledgeDocument = typeof knowledgeDocuments.$inferSelect;

// RAG知识块表 - 存储文档分块和向量embeddings
export const knowledgeChunks = pgTable("knowledge_chunks", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull().references(() => knowledgeDocuments.id, { onDelete: 'cascade' }),
  chunkIndex: integer("chunk_index").notNull(), // 块在文档中的顺序
  chunkText: text("chunk_text").notNull(), // 分块文本内容
  embedding: vector("embedding", { dimensions: 1536 }), // OpenAI/DeepSeek embedding维度
  metadata: jsonb("metadata").$type<Record<string, any>>().default({}), // 页码、章节等
  tokenCount: integer("token_count"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertKnowledgeChunkSchema = createInsertSchema(knowledgeChunks).omit({
  id: true,
  createdAt: true,
});
export type InsertKnowledgeChunk = z.infer<typeof insertKnowledgeChunkSchema>;
export type KnowledgeChunk = typeof knowledgeChunks.$inferSelect;

// RAG查询历史表
export const ragQueries = pgTable("rag_queries", {
  id: serial("id").primaryKey(),
  queryText: text("query_text").notNull(),
  queryEmbedding: vector("query_embedding", { dimensions: 1536 }),
  retrievedChunks: jsonb("retrieved_chunks").$type<number[]>().default([]), // chunk IDs
  generatedAnswer: text("generated_answer"),
  topKResults: integer("top_k_results").default(5),
  similarityThreshold: real("similarity_threshold").default(0.7),
  reranked: boolean("reranked").default(false),
  userId: text("user_id"),
  sessionId: text("session_id"),
  responseTime: integer("response_time"), // 毫秒
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRagQuerySchema = createInsertSchema(ragQueries).omit({
  id: true,
  createdAt: true,
});
export type InsertRagQuery = z.infer<typeof insertRagQuerySchema>;
export type RagQuery = typeof ragQueries.$inferSelect;

// RAG反馈表 - 用户对查询结果的反馈
export const ragFeedback = pgTable("rag_feedback", {
  id: serial("id").primaryKey(),
  queryId: integer("query_id").notNull().references(() => ragQueries.id, { onDelete: 'cascade' }),
  feedbackType: text("feedback_type").notNull(), // thumbs_up, thumbs_down, correction
  rating: integer("rating"), // 1-5星
  comment: text("comment"),
  correctedAnswer: text("corrected_answer"), // 用户修正的答案
  relevantChunkIds: jsonb("relevant_chunk_ids").$type<number[]>().default([]), // 用户标注的相关块
  userId: text("user_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRagFeedbackSchema = createInsertSchema(ragFeedback).omit({
  id: true,
  createdAt: true,
});
export type InsertRagFeedback = z.infer<typeof insertRagFeedbackSchema>;
export type RagFeedback = typeof ragFeedback.$inferSelect;
