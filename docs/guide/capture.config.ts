// What capture.sh gives Cypress: the pictures' own spec, and a window that holds the whole page.
import { defineConfig } from 'cypress';

export default defineConfig({
  allowCypressEnv: false,
  e2e: {
    baseUrl: 'http://localhost:4173',
    specPattern: 'docs/guide/capture.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    screenshotsFolder: 'cypress/screenshots/guide',
    video: false,
    viewportWidth: 1280,
    viewportHeight: 720,
  },
});
