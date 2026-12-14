// Schema migrations (SPEC 5.4). Never drop user data: fill missing fields, keep everything else.

import { DEFAULT_DECK, SCHEMA_VERSION } from './constants.js';
import { newCardState } from './srs.js';

/**
 * Fills SRS fields that an older or hand-edited card may be missing.
 * @param {object} card
 * @returns {object} a new card object
 */
export function migrateCard(card) {
  const srs = newCardState();
  const filled = Object.fromEntries(Object.keys(srs).map((key) => [key, card[key] ?? srs[key]]));
  return { ...card, ...filled, back: card.back ?? '', deck: card.deck || DEFAULT_DECK };
}

/**
 * @param {object} settings stored settings (may be from an older version)
 * @param {object} defaults
 * @returns {object} settings at the current schema version
 */
export function migrateSettings(settings, defaults) {
  return { ...defaults, ...settings, schemaVersion: SCHEMA_VERSION };
}
