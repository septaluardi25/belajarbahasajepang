import express, { type Express } from "express";
import { apiV1Router } from "./routes";

export const app: Express = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use("/api/v1", apiV1Router);

export default app;
