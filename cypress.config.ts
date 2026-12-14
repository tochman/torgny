import { defineConfig } from 'cypress';

export default defineConfig({
  // No test reads Cypress.env(); keep browser code from reading environment values.
  allowCypressEnv: false,
  e2e: {
    // `vite preview` port (see package.json "preview").
    baseUrl: 'http://localhost:4173',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    video: false,
    viewportWidth: 1280,
    viewportHeight: 800,
  },
});
