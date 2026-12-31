import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { likes } from "../db/schema";
import { requireAuth } from "../middleware/requireAuth";
import { findPost } from "./posts";

export const likesRouter = Router();

likesRouter.put("/posts/:id/like", requireAuth, async (req, res) => {
  const post = await findPost(req.params.id, res);
  if (!post) return;

  await db.insert(likes)
    .values({ postId: post.id, userId: res.locals.user.id })
    .onConflictDoNothing();
  res.json({ liked: true });
});

likesRouter.delete("/posts/:id/like", requireAuth, async (req, res) => {
  const post = await findPost(req.params.id, res);
  if (!post) return;

  await db.delete(likes)
    .where(and(eq(likes.postId, post.id), eq(likes.userId, res.locals.user.id)));
  res.json({ liked: false });
});