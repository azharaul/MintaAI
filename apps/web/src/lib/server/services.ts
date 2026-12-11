import {
  ActivityService,
  AgentRuntimeService,
  BackupService,
  ChatService,
  KnowledgeService,
  PlannerService,
  ProjectService,
  ProviderService,
  SettingsService,
  SpecificationService,
  TaskService,
  WorkflowService,
} from "@mintaai/core";
import {
  closeDatabase,
  createDatabase,
  type AppDatabase,
} from "@mintaai/database";

export interface AppServices {
  db: AppDatabase;
  projects: ProjectService;
  activity: ActivityService;
  settings: SettingsService;
  providers: ProviderService;
  specs: SpecificationService;
  chat: ChatService;
  planner: PlannerService;
  knowledge: KnowledgeService;
  tasks: TaskService;
  agents: AgentRuntimeService;
  workflows: WorkflowService;
  backups: BackupService;
}

const globalForMintaAI = globalThis as unknown as {
  __mintaaiServicesPromise?: Promise<AppServices>;
};

async function initServices(): Promise<AppServices> {
  const db = await createDatabase();
  const activity = new ActivityService(db);
  const projects = new ProjectService(db, activity);
  const settings = new SettingsService(db, activity);
  const providers = new ProviderService(db, activity);
  const specs = new SpecificationService(db, activity);
  const chat = new ChatService(db, activity, providers);
  const planner = new PlannerService(db, activity, providers, specs);
  const knowledge = new KnowledgeService(db, activity);
  const tasks = new TaskService(db, activity);
  const agents = new AgentRuntimeService(db, activity, tasks, knowledge);
  const workflows = new WorkflowService(db, activity);
  const backups = new BackupService(db, activity);
  return {
    db,
    projects,
    activity,
    settings,
    providers,
    specs,
    chat,
    planner,
    knowledge,
    tasks,
    agents,
    workflows,
    backups,
  };
}

export function getServices(): Promise<AppServices> {
  if (!globalForMintaAI.__mintaaiServicesPromise) {
    globalForMintaAI.__mintaaiServicesPromise = initServices().catch((err) => {
      globalForMintaAI.__mintaaiServicesPromise = undefined;
      throw err;
    });
  }
  return globalForMintaAI.__mintaaiServicesPromise;
}

export async function resetServices(): Promise<void> {
  const existingPromise = globalForMintaAI.__mintaaiServicesPromise;
  globalForMintaAI.__mintaaiServicesPromise = undefined;
  if (!existingPromise) {
    return;
  }
  try {
    const services = await existingPromise;
    closeDatabase(services.db);
  } catch {
    // Ignore initialization failures while resetting cached services
  }
}
