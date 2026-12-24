import { errorCodeSchema } from '@atc/shared';
import { expect, it } from 'vitest';
import fr from '../src/i18n/locales/fr.json';

it('has a French message for every API error code', () => {
  expect(Object.keys(fr.errors)).toEqual(expect.arrayContaining(errorCodeSchema.options));
});
