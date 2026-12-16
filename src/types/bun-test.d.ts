// Bun executes the unit-test files, while the production app's TypeScript
// project intentionally does not depend on Bun's package-level type bundle.
declare module 'bun:test' {
  export const afterEach: (callback: () => void | Promise<void>) => void;
  export const describe: (name: string, callback: () => void) => void;
  export const test: (name: string, callback: () => void | Promise<void>) => void;
  export const expect: (actual: unknown) => any;
}
