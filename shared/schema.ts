import { pgTable, text, serial, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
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
