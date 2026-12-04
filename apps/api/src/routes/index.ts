import type { FastifyInstance } from 'fastify';
import { healthRoutes } from './health.js';
import { docsRoutes } from './docs.js';
import { donationRoutes } from './donations.js';

/** A domain route module: registers its endpoints against the app. */
export type RouteModule = (app: FastifyInstance) => void | Promise<void>;

/** Every route module the API serves. Add new modules here. */
export const routeModules: RouteModule[] = [healthRoutes, docsRoutes, donationRoutes];

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  for (const register of routeModules) {
    await register(app);
  }
}
