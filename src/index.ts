import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { chatRouter } from "./routes/chat";
import { healthRouter } from "./routes/health";
import { knowledgeRouter } from "./routes/knowledge";

const app = new Hono();

// Kích hoạt CORS
app.use("/*", cors());

// Mount APIs
app.route("/api/chat", chatRouter);
app.route("/api/health", healthRouter);
app.route("/api/knowledge", knowledgeRouter);

// Serve static web UI
app.use("/*", serveStatic({ root: "./public" }));

const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;

console.log(`🚀 CRM Agent Server is running at http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
