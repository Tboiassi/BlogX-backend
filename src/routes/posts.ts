import { Router, type Response } from "express";
import { desc, eq, count, getTableColumns, and } from "drizzle-orm";
import { user } from "../db/auth-schema";
import { db } from "../db";
import { posts, likes } from "../db/schema";
import { requireAuth } from "../middleware/requireAuth";
import { createPostSchema, updatePostSchema, idSchema } from "../validators/post";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth/auth";

export const postsRouter = Router();

// finds a post, or sends 404 and returns null
export async function findPost(id: unknown, res: Response) {
  const parsed = idSchema.safeParse(id);
  const [post] = parsed.success
    ? await db.select().from(posts).where(eq(posts.id, parsed.data))
    : [];
  if (!post) res.status(404).json({ error: "Post not found" });
  return post ?? null;
}

postsRouter.get("/", async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const list = await db
    .select({ ...getTableColumns(posts), authorName: user.name })
    .from(posts)
    .leftJoin(user, eq(posts.authorId, user.id))
    .orderBy(desc(posts.createdAt))
    .limit(10)
    .offset((page - 1) * 10);
  res.json(list);
});

postsRouter.get("/:id", async (req, res) => {
  const post = await findPost(req.params.id, res);
  if (!post) return;

  const [author] = await db.select({ name: user.name }).from(user).where(eq(user.id, post.authorId));
  const [result] = await db.select({ total: count() }).from(likes).where(eq(likes.postId, post.id));
  
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  const mine = session ? await db.select().from(likes).where(and(eq(likes.postId, post.id), eq(likes.userId, session.user.id)))
  : [];
  res.json({ ...post, authorName: author?.name, likesCount: result?.total ?? 0, likedByMe: mine.length > 0 });
});

postsRouter.post("/", requireAuth, async (req, res) => {
  const result = createPostSchema.safeParse(req.body);
  if (!result.success) return void res.status(400).json({ errors: result.error.issues });

  const [post] = await db.insert(posts)
    .values({ ...result.data, authorId: res.locals.user.id })
    .returning();
  res.status(201).json(post);
});

postsRouter.patch("/:id", requireAuth, async (req, res) => {
  const result = updatePostSchema.safeParse(req.body);
  if (!result.success) return void res.status(400).json({ errors: result.error.issues });

  const post = await findPost(req.params.id, res);
  if (!post) return;
  if (post.authorId !== res.locals.user.id) {
    return void res.status(403).json({ error: "This is not your post" });
  }

  const [updated] = await db.update(posts)
    .set({ ...result.data, updatedAt: new Date() })
    .where(eq(posts.id, post.id))
    .returning();
  res.json(updated);
});

postsRouter.delete("/:id", requireAuth, async (req, res) => {
  const post = await findPost(req.params.id, res);
  if (!post) return;
  if (post.authorId !== res.locals.user.id) {
    return void res.status(403).json({ error: "This is not your post" });
  }

  await db.delete(posts).where(eq(posts.id, post.id));
  res.status(204).end();
});