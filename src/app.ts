
import express from "express";
import cors from "cors";
import type { Request, Response } from "express";
import cookieParser from "cookie-parser";
import swaggerUI from "swagger-ui-express";
import SwaggerParser from "@apidevtools/swagger-parser";
import path from "path";

import authRoutes from "./modules/auth/auth.routes";
import eventRoutes from "./modules/events/events.routes";
import hospitalRoutes from "./modules/hospitals/hospitals.route";
import { errorHandler } from "./middlewares/error.middleware";

const app = express();

// Middlewares
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// API Routes
app.use("/auth", authRoutes);
app.use("/events", eventRoutes);
app.use("/", hospitalRoutes);

// Health Check
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "ResQNet API is running",
  });
});

// Swagger Documentation
export const setupSwagger = async () => {
  const swaggerPath = path.join(__dirname, "./docs/swagger.yaml");

  const swaggerDoc = await SwaggerParser.bundle(swaggerPath);

  app.use(
    "/api-docs",
    swaggerUI.serve,
    swaggerUI.setup(swaggerDoc)
  );

  console.log("Swagger documentation initialized successfully");
};

// Error Handler (keep last)
app.use(errorHandler);

export default app;
