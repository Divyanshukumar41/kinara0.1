require("dotenv").config();
const app = require("./app");
const connectDatabase = require("./config/db");
const port = Number(process.env.PORT) || 5000;
let server;
async function start() {
  try {
    await connectDatabase();
    server = app.listen(port, () =>
      console.info(`Kinara API listening on port ${port}`),
    );
  } catch (error) {
    console.error("Unable to start Kinara API:", error.message);
    process.exit(1);
  }
}
async function shutdown(signal) {
  console.info(`${signal} received. Closing server...`);
  if (server) server.close(() => process.exit(0));
  else process.exit(0);
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
start();
