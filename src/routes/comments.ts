import { Router } from "express";
import { asc, eq, getTableColumns } from "drizzle-orm";
import { db } from "../db";
import { comments } from "../db/schema";
import { requireAuth } from "../middleware/requireAuth";
import { commentSchema } from "../validators/comment";
import { idSchema } from "../validators/post";
import { findPost } from "./posts";
import { user } from "../db/auth-schema";

export const commentsRouter = Router();

commentsRouter.get("/posts/:id/comments", async (req, res) => {
  const post = await findPost(req.params.id, res);
  if (!post) return;

  const list = await db.select({ ...getTableColumns(comments), authorName: user.name })
  .from(comments)
  .leftJoin(user, eq(comments.authorId, user.id))
  .where(eq(comments.postId, post.id))
  .orderBy(asc(comments.createdAt));
  res.json(list);
});

commentsRouter.post("/posts/:id/comments", requireAuth, async (req, res) => {
  const result = commentSchema.safeParse(req.body);
  if (!result.success) return void res.status(400).json({ errors: result.error.issues });

  const post = await findPost(req.params.id, res);
  if (!post) return;

  const [comment] = await db.insert(comments)
    .values({ body: result.data.body, postId: post.id, authorId: res.locals.user.id })
    .returning();
  res.status(201).json(comment);
});

commentsRouter.delete("/comments/:id", requireAuth, async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  const [comment] = id.success
    ? await db.select().from(comments).where(eq(comments.id, id.data))
    : [];
  if (!comment) return void res.status(404).json({ error: "Comment not found" });
  if (comment.authorId !== res.locals.user.id) {
    return void res.status(403).json({ error: "This is not your comment" });
  }

  await db.delete(comments).where(eq(comments.id, comment.id));
  res.status(204).end();
});