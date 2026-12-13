// Expected user-input problems: shown on screen, not logged as errors.

export class InputError extends Error {
  /** @param {string} message user-facing Korean message */
  constructor(message) {
    super(message);
    this.name = 'InputError';
  }
}
