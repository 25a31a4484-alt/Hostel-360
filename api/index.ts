import { createApiApp } from '../server/apiApp';

/**
 * Vercel Serverless Function entrypoint for all /api/* routes.
 * Vercel routes requests matching /api/(.*) here via vercel.json.
 */
const app = createApiApp();

export default app;
