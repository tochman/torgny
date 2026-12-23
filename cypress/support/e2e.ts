import 'cypress-axe';
import './commands';
import './editorialStub';

// The tests' browser asks for Swedish: in CI it asks for English, which would give an English site on a
// first visit (US-0104 FR1.2). A test can set its own languages in onBeforeLoad.
Cypress.on('window:before:load', (win) => {
  if (Object.hasOwn(win.navigator, 'languages')) return;
  Object.defineProperty(win.navigator, 'languages', { configurable: true, value: ['sv-SE', 'sv'] });
});
