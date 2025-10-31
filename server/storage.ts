import { 
  type Project, 
  type InsertProject,
  type Requirement,
  type InsertRequirement,
  type AgentTask,
  type InsertAgentTask,
  type TaskOutput,
  type InsertTaskOutput,
  type KnowledgeBase,
  type InsertKnowledgeBase,
  type KnowledgeDocument,
  type InsertKnowledgeDocument,
  type KnowledgeChunk,
  type InsertKnowledgeChunk,
  type RagQuery,
  type InsertRagQuery,
  type RagFeedback,
  type InsertRagFeedback,
  type User,
  type InsertUser,
  type Role,
  type InsertRole,
  type Permission,
  type InsertPermission,
  type AiModel,
  type InsertAiModel,
  type SystemSetting,
  type InsertSystemSetting,
  type AuditLog,
  type InsertAuditLog,
  projects,
  requirements,
  agentTasks,
  taskOutputs,
  knowledgeBase,
  knowledgeDocuments,
  knowledgeChunks,
  ragQueries,
  ragFeedback,
  users,
  roles,
  permissions,
  userRoles,
  aiModels,
  systemSettings,
  auditLogs
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // Projects
  createProject(project: InsertProject): Promise<Project>;
  getProject(id: number): Promise<Project | undefined>;
  getAllProjects(): Promise<Project[]>;
  updateProjectStatus(id: number, status: string): Promise<void>;
  updateProject(id: number, data: Partial<Project>): Promise<void>;

  // Requirements
  createRequirement(requirement: InsertRequirement): Promise<Requirement>;
  getRequirementByProjectId(projectId: number): Promise<Requirement | undefined>;

  // Agent Tasks
  createAgentTask(task: InsertAgentTask): Promise<AgentTask>;
  getAgentTask(id: number): Promise<AgentTask | undefined>;
  getAgentTasksByProjectId(projectId: number): Promise<AgentTask[]>;
  updateAgentTaskStatus(id: number, status: string, progress?: number, currentTask?: string): Promise<void>;
  completeAgentTask(id: number): Promise<void>;

  // Task Outputs
  createTaskOutput(output: InsertTaskOutput): Promise<TaskOutput>;
  getTaskOutputsByTaskId(taskId: number): Promise<TaskOutput[]>;
  deleteTaskOutputs(taskId: number): Promise<void>;

  // Knowledge Base
  createKnowledgeBase(kb: InsertKnowledgeBase): Promise<KnowledgeBase>;
  getAllKnowledgeBase(): Promise<KnowledgeBase[]>;

  // Knowledge Documents (RAG)
  createKnowledgeDocument(data: InsertKnowledgeDocument): Promise<KnowledgeDocument>;
  updateKnowledgeDocument(id: number, data: Partial<KnowledgeDocument>): Promise<void>;
  getAllKnowledgeDocuments(): Promise<KnowledgeDocument[]>;
  deleteKnowledgeDocument(id: number): Promise<void>;

  // Knowledge Chunks (RAG)
  createKnowledgeChunk(data: InsertKnowledgeChunk): Promise<KnowledgeChunk>;
  getKnowledgeChunksByDocumentId(documentId: number): Promise<KnowledgeChunk[]>;
  searchKnowledgeChunks(queryEmbedding: number[], topK: number, similarityThreshold: number): Promise<Array<KnowledgeChunk & { similarity: number }>>;

  // RAG Queries
  createRagQuery(data: InsertRagQuery): Promise<RagQuery>;
  getRagQuery(id: number): Promise<RagQuery | undefined>;
  getAllRagQueries(limit?: number): Promise<RagQuery[]>;

  // RAG Feedback
  createRagFeedback(data: InsertRagFeedback): Promise<RagFeedback>;
  getRagFeedbackByQueryId(queryId: number): Promise<RagFeedback[]>;

  // AI Models
  createAiModel(model: InsertAiModel): Promise<AiModel>;
  getAllAiModels(): Promise<AiModel[]>;
  getAiModel(id: number): Promise<AiModel | undefined>;
  updateAiModel(id: number, data: Partial<AiModel>): Promise<void>;
  deleteAiModel(id: number): Promise<void>;
  getDefaultAiModel(): Promise<AiModel | undefined>;
  setDefaultAiModel(id: number): Promise<void>;

  // System Settings
  createSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting>;
  getAllSystemSettings(): Promise<SystemSetting[]>;
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  updateSystemSetting(key: string, value: string): Promise<void>;
  deleteSystemSetting(key: string): Promise<void>;

  // Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAllAuditLogs(limit?: number): Promise<AuditLog[]>;
  getAuditLogsByUser(userId: number, limit?: number): Promise<AuditLog[]>;

  // Users
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUser(id: number, data: Partial<User>): Promise<void>;
  deleteUser(id: number): Promise<void>;

  // User Roles
  getUserRoles(userId: number): Promise<Role[]>;
  assignUserRole(userId: number, roleId: number): Promise<void>;
  removeUserRole(userId: number, roleId: number): Promise<void>;
  
  // Roles
  getAllRoles(): Promise<Role[]>;
  getRole(id: number): Promise<Role | undefined>;
}

export class DbStorage implements IStorage {
  // Projects
  async createProject(project: InsertProject): Promise<Project> {
    const [created] = await db.insert(projects).values(project).returning();
    return created;
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async getAllProjects(): Promise<Project[]> {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async updateProjectStatus(id: number, status: string): Promise<void> {
    await db.update(projects)
      .set({ status, updatedAt: new Date() })
      .where(eq(projects.id, id));
  }

  async updateProject(id: number, data: Partial<Project>): Promise<void> {
    await db.update(projects)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(projects.id, id));
  }

  // Requirements
  async createRequirement(requirement: InsertRequirement): Promise<Requirement> {
    const [created] = await db.insert(requirements).values([requirement]).returning();
    return created;
  }

  async getRequirementByProjectId(projectId: number): Promise<Requirement | undefined> {
    const [requirement] = await db.select()
      .from(requirements)
      .where(eq(requirements.projectId, projectId));
    return requirement;
  }

  // Agent Tasks
  async createAgentTask(task: InsertAgentTask): Promise<AgentTask> {
    const [created] = await db.insert(agentTasks).values([task]).returning();
    return created;
  }

  async getAgentTask(id: number): Promise<AgentTask | undefined> {
    const [task] = await db.select().from(agentTasks).where(eq(agentTasks.id, id));
    return task;
  }

  async getAgentTasksByProjectId(projectId: number): Promise<AgentTask[]> {
    return db.select()
      .from(agentTasks)
      .where(eq(agentTasks.projectId, projectId))
      .orderBy(agentTasks.priority, agentTasks.createdAt);
  }

  async updateAgentTaskStatus(
    id: number, 
    status: string, 
    progress?: number, 
    currentTask?: string
  ): Promise<void> {
    const updates: any = { status };
    if (progress !== undefined) updates.progress = progress;
    if (currentTask !== undefined) updates.currentTask = currentTask;
    if (status === "running" && !updates.startedAt) updates.startedAt = new Date();

    await db.update(agentTasks).set(updates).where(eq(agentTasks.id, id));
  }

  async completeAgentTask(id: number): Promise<void> {
    await db.update(agentTasks)
      .set({ 
        status: "completed", 
        progress: 100, 
        completedAt: new Date() 
      })
      .where(eq(agentTasks.id, id));
  }

  // Task Outputs
  async createTaskOutput(output: InsertTaskOutput): Promise<TaskOutput> {
    const [created] = await db.insert(taskOutputs).values(output).returning();
    return created;
  }

  async getTaskOutputsByTaskId(taskId: number): Promise<TaskOutput[]> {
    return db.select()
      .from(taskOutputs)
      .where(eq(taskOutputs.taskId, taskId))
      .orderBy(desc(taskOutputs.createdAt));
  }

  async deleteTaskOutputs(taskId: number): Promise<void> {
    await db.delete(taskOutputs).where(eq(taskOutputs.taskId, taskId));
  }

  // Knowledge Base
  async createKnowledgeBase(kb: InsertKnowledgeBase): Promise<KnowledgeBase> {
    const [created] = await db.insert(knowledgeBase).values([kb]).returning();
    return created;
  }

  async getAllKnowledgeBase(): Promise<KnowledgeBase[]> {
    return db.select().from(knowledgeBase).orderBy(desc(knowledgeBase.createdAt));
  }

  // Knowledge Documents (RAG)
  async createKnowledgeDocument(data: InsertKnowledgeDocument): Promise<KnowledgeDocument> {
    const [created] = await db.insert(knowledgeDocuments).values([data]).returning();
    return created;
  }

  async updateKnowledgeDocument(id: number, data: Partial<KnowledgeDocument>): Promise<void> {
    await db.update(knowledgeDocuments)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(knowledgeDocuments.id, id));
  }

  async getAllKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
    return db.select().from(knowledgeDocuments).orderBy(desc(knowledgeDocuments.createdAt));
  }

  async deleteKnowledgeDocument(id: number): Promise<void> {
    await db.delete(knowledgeDocuments).where(eq(knowledgeDocuments.id, id));
  }

  // Knowledge Chunks (RAG)
  async createKnowledgeChunk(data: InsertKnowledgeChunk): Promise<KnowledgeChunk> {
    const [created] = await db.insert(knowledgeChunks).values(data).returning();
    return created;
  }

  async getKnowledgeChunksByDocumentId(documentId: number): Promise<KnowledgeChunk[]> {
    return db.select()
      .from(knowledgeChunks)
      .where(eq(knowledgeChunks.documentId, documentId))
      .orderBy(knowledgeChunks.chunkIndex);
  }

  async searchKnowledgeChunks(
    queryEmbedding: number[], 
    topK: number, 
    similarityThreshold: number
  ): Promise<Array<KnowledgeChunk & { similarity: number }>> {
    const embeddingStr = `[${queryEmbedding.join(',')}]`;
    
    const results = await db.execute(sql`
      SELECT 
        kc.*,
        1 - (kc.embedding <=> ${embeddingStr}::vector) as similarity
      FROM knowledge_chunks kc
      WHERE kc.embedding IS NOT NULL
        AND 1 - (kc.embedding <=> ${embeddingStr}::vector) >= ${similarityThreshold}
      ORDER BY kc.embedding <=> ${embeddingStr}::vector
      LIMIT ${topK}
    `);

    return results.rows as Array<KnowledgeChunk & { similarity: number }>;
  }

  // RAG Queries
  async createRagQuery(data: InsertRagQuery): Promise<RagQuery> {
    const [created] = await db.insert(ragQueries).values([data]).returning();
    return created;
  }

  async getRagQuery(id: number): Promise<RagQuery | undefined> {
    const [query] = await db.select()
      .from(ragQueries)
      .where(eq(ragQueries.id, id))
      .limit(1);
    return query;
  }

  async getAllRagQueries(limit: number = 100): Promise<RagQuery[]> {
    return db.select()
      .from(ragQueries)
      .orderBy(desc(ragQueries.createdAt))
      .limit(limit);
  }

  // RAG Feedback
  async createRagFeedback(data: InsertRagFeedback): Promise<RagFeedback> {
    const [created] = await db.insert(ragFeedback).values([data]).returning();
    return created;
  }

  async getRagFeedbackByQueryId(queryId: number): Promise<RagFeedback[]> {
    return db.select()
      .from(ragFeedback)
      .where(eq(ragFeedback.queryId, queryId))
      .orderBy(desc(ragFeedback.createdAt));
  }

  // AI Models
  async createAiModel(model: InsertAiModel): Promise<AiModel> {
    const [created] = await db.insert(aiModels).values(model).returning();
    return created;
  }

  async getAllAiModels(): Promise<AiModel[]> {
    return db.select().from(aiModels).orderBy(desc(aiModels.createdAt));
  }

  async getAiModel(id: number): Promise<AiModel | undefined> {
    const [model] = await db.select().from(aiModels).where(eq(aiModels.id, id));
    return model;
  }

  async updateAiModel(id: number, data: Partial<AiModel>): Promise<void> {
    await db.update(aiModels)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(aiModels.id, id));
  }

  async deleteAiModel(id: number): Promise<void> {
    await db.delete(aiModels).where(eq(aiModels.id, id));
  }

  async getDefaultAiModel(): Promise<AiModel | undefined> {
    const [model] = await db.select().from(aiModels).where(eq(aiModels.isDefault, true));
    return model;
  }

  async setDefaultAiModel(id: number): Promise<void> {
    // 先将所有模型的isDefault设为false
    await db.update(aiModels).set({ isDefault: false });
    // 再将指定模型设为默认
    await db.update(aiModels)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(eq(aiModels.id, id));
  }

  // System Settings
  async createSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting> {
    const [created] = await db.insert(systemSettings).values(setting).returning();
    return created;
  }

  async getAllSystemSettings(): Promise<SystemSetting[]> {
    return db.select().from(systemSettings).orderBy(systemSettings.category, systemSettings.key);
  }

  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting;
  }

  async updateSystemSetting(key: string, value: string): Promise<void> {
    await db.update(systemSettings)
      .set({ value, updatedAt: new Date() })
      .where(eq(systemSettings.key, key));
  }

  async deleteSystemSetting(key: string): Promise<void> {
    await db.delete(systemSettings).where(eq(systemSettings.key, key));
  }

  // Audit Logs
  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [created] = await db.insert(auditLogs).values(log).returning();
    return created;
  }

  async getAllAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
  }

  async getAuditLogsByUser(userId: number, limit: number = 100): Promise<AuditLog[]> {
    return db.select()
      .from(auditLogs)
      .where(eq(auditLogs.userId, userId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }

  // Users
  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<void> {
    await db.update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // User Roles
  async getUserRoles(userId: number): Promise<Role[]> {
    const result = await db.select({ role: roles })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId));
    return result.map(r => r.role);
  }

  async assignUserRole(userId: number, roleId: number): Promise<void> {
    await db.insert(userRoles).values({ userId, roleId });
  }

  async removeUserRole(userId: number, roleId: number): Promise<void> {
    await db.delete(userRoles)
      .where(and(
        eq(userRoles.userId, userId),
        eq(userRoles.roleId, roleId)
      ));
  }

  // Roles
  async getAllRoles(): Promise<Role[]> {
    return db.select().from(roles).orderBy(roles.name);
  }

  async getRole(id: number): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.id, id));
    return role;
  }
}

export const storage = new DbStorage();
