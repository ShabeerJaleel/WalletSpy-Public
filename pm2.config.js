module.exports = {
  apps: [
    {
      name: "server",
      script: "packages/server/src/server.ts",
      interpreter: "node",
      interpreter_args: "-r ts-node/register",
      watch: ["packages/server/src"], // Optional: Restart on changes
      env: {
        NODE_ENV: "development",
      },
      env_production: {
        NODE_ENV: "production",
      },
    },
    // Add other services here as needed
    // Example:
    // {
    //   name: "web-client",
    //   script: "packages/web-client/src/index.js",
    //   ...
    // },
  ],
};