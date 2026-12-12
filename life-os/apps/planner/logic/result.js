// Tiny validation result helpers shared by logic modules.

/** @template T @param {T} value @returns {{ok: true, value: T}} */
export const ok = (value) => ({ ok: true, value });

/** @param {string} error @returns {{ok: false, error: string}} */
export const fail = (error) => ({ ok: false, error });
