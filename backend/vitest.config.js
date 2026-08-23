const { defineConfig } = require("vitest/config");

module.exports = defineConfig({
  test: {
    environment: "node",
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
    // Several test files spin up their own mongodb-memory-server instance;
    // keep them sequential to avoid contention on constrained CI/dev boxes.
    fileParallelism: false,
  },
});
