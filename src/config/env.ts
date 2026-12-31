if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing");

export const env = {
   port: Number(process.env.PORT ?? 3000),
   databaseUrl: process.env.DATABASE_URL,
   clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
};