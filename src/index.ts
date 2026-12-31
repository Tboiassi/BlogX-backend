import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth/auth";
import { requireAuth } from "./middleware/requireAuth";
import { db } from "./db";
import { posts } from "./db/schema";
import { env } from "./config/env";
import { postsRouter } from "./routes/posts";
import { commentsRouter } from "./routes/comments";
import { likesRouter } from "./routes/likes";

const app = express();

app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.all("/api/auth/*splat", toNodeHandler(auth)); // before express.json()
app.use(express.json());
app.use("/api/posts", postsRouter);
app.use("/api", commentsRouter);
app.use("/api", likesRouter)

app.get("/health", async (_req, res) => {
  await db.select().from(posts).limit(1);
  res.json({ status: "ok" });
});

app.get("/api/me", requireAuth, (_req, res) => {
  res.json(res.locals.user);
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};

app.use(errorHandler);

app.listen(env.port, () => console.log(`http://localhost:${env.port}`));