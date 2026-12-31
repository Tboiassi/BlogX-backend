import { z } from "zod";

export const createPostSchema = z.object({
   title: z.string().trim().min(1).max(150),
   body: z.string().trim().min(1).max(20000),
});

export const updatePostSchema = createPostSchema.partial().refine((data) => Object.keys(data).length > 0, "Send a title or body");

export const idSchema = z.uuid();   