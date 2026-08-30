module.exports = {
  ci: {
    collect: {
      startServerCommand: "node tests/serve-dist.mjs",
      startServerReadyPattern: "Serving dist",
      url: [
        "http://127.0.0.1:4321/",
        "http://127.0.0.1:4321/posts/pws-cup/okayama/okayama-css/",
        "http://127.0.0.1:4321/tags/",
      ],
      numberOfRuns: 1,
      settings: {
        chromeFlags: "--headless --no-sandbox --disable-dev-shm-usage",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.8 }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci/reports",
    },
  },
};
