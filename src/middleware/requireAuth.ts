import type { Request, RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth/auth";

export const requireAuth: RequestHandler = async (req, res, next) => {
   const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
   if (!session) return void res.status(401).json({ error: "Please log in" });
   res.locals.user = session.user;
   next();
};