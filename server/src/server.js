import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import app from "./app.js";

async function start() {
  try {
    await connectDB();
    console.log("Connected to MongoDB:", env.mongoUri);
    app.listen(env.port, () => {
      console.log(`MS WATCHES API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start MS WATCHES server:", err);
    process.exit(1);
  }
}

start();
