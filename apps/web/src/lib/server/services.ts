import {
  ActivityService,
  ProjectService,
  SettingsService,
} from '@mintaai/core';
import { createDatabase, type AppDatabase } from '@mintaai/database';

export interface AppServices {
  db: AppDatabase;
  projects: ProjectService;
  activity: ActivityService;
  settings: SettingsService;
}

const globalForMintaAI = globalThis as unknown as {
  __mintaaiServicesPromise?: Promise<AppServices>;
};

async function initServices(): Promise<AppServices> {
  const db = await createDatabase();
  const activity = new ActivityService(db);
  const projects = new ProjectService(db, activity);
  const settings = new SettingsService(db, activity);
  return { db, projects, activity, settings };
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
