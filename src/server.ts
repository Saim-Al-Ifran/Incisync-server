import "dotenv/config";
import app, { setupSwagger } from "./app";
import { prisma } from "./lib/prisma";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to PostgreSQL
    await prisma.$connect();
    console.log("Database connected successfully");

    // Initialize Swagger
    await setupSwagger();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Swagger: http://localhost:${PORT}/api-docs/`);
    });

  } catch (error) {
    console.error("Server startup failed:", error);

    // Disconnect Prisma if startup fails
    await prisma.$disconnect();

    process.exit(1);
  }
};

startServer();
