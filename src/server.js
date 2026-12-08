import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { seedDatabase } from "./seed/seedData.js";
import { createApp } from "./app.js";

async function startServer() {
  await connectDatabase(env.mongodbUri);
  if (env.autoSeed) {
    await seedDatabase();
  }

  const { app } = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Resortia CRM backend running on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("Server failed to start:", error);
  process.exit(1);
});
