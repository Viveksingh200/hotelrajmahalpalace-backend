import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { seedDatabase } from "./seedData.js";

async function run() {
  const force = process.argv.includes("--force");
  await connectDatabase(env.mongodbUri);
  const result = await seedDatabase({ force });
  console.log(
    result.skipped
      ? "Database already contains initial data (use --force to reset)."
      : "Seeded Resortia CRM database successfully."
  );
  await disconnectDatabase();
}

run().catch((error) => {
  console.error("Failed to seed database:", error);
  process.exit(1);
});
