import '@testing-library/jest-dom/vitest';

// jsdom does not implement the observer used by the searchable Select popup.
globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
