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
  projects,
  requirements,
  agentTasks,
  taskOutputs,
  knowledgeBase
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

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

  // Knowledge Base
  createKnowledgeBase(kb: InsertKnowledgeBase): Promise<KnowledgeBase>;
  getAllKnowledgeBase(): Promise<KnowledgeBase[]>;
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
    const [created] = await db.insert(requirements).values(requirement).returning();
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
    const [created] = await db.insert(agentTasks).values(task).returning();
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

  // Knowledge Base
  async createKnowledgeBase(kb: InsertKnowledgeBase): Promise<KnowledgeBase> {
    const [created] = await db.insert(knowledgeBase).values(kb).returning();
    return created;
  }

  async getAllKnowledgeBase(): Promise<KnowledgeBase[]> {
    return db.select().from(knowledgeBase).orderBy(desc(knowledgeBase.createdAt));
  }
}

export const storage = new DbStorage();
