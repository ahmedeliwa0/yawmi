// The parts talk to the browser for storage and the DOM. The tests only exercise the
// pure helpers, so a stub that answers every call with "nothing there" is enough.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.document = {
  getElementById: () => null,
  addEventListener: () => {},
  createElement: () => ({ style: {}, setAttribute: () => {}, appendChild: () => {} }),
  querySelector: () => null,
  body: { appendChild: () => {} },
};
globalThis.window = globalThis;
globalThis.location = { hash: '' };
