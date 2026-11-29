import {
  DISPATCH_CHANGE_REASON_CODES,
  IncidentPriority,
  IncidentStatus,
  IncidentType,
  PRIORITY_LABELS,
  ResourceType,
} from '@agap/shared';
import { en, fil } from '@/lib/i18n/translations';

/**
 * Live Dispatch EN / FIL toggle. TypeScript already makes `fil` carry every key `en` has;
 * these checks cover what the type can't: every enum value the screen shows has words in
 * both languages, and the English priority words stay the shared MOD-24 labels.
 */
describe('Live Dispatch translations', () => {
  const lookups = [
    ['category', Object.values(IncidentType)],
    ['priority', Object.values(IncidentPriority)],
    ['status', Object.values(IncidentStatus)],
    ['unitType', Object.values(ResourceType)],
    ['changeReason', DISPATCH_CHANGE_REASON_CODES],
  ] as const;

  it.each(lookups)('every %s value has English and Filipino words', (key, values) => {
    for (const value of values) {
      expect(en.dispatch[key][value]).toBeTruthy();
      expect(fil.dispatch[key][value]).toBeTruthy();
    }
  });

  it('English priority words are the shared labels (Immediate / Urgent / Prompt / Standard)', () => {
    for (const p of Object.values(IncidentPriority)) {
      expect(en.dispatch.priority[p]).toBe(PRIORITY_LABELS[p]);
    }
  });

  it('every plain string is non-empty in Filipino, and templates fill their values', () => {
    for (const [key, value] of Object.entries(fil.dispatch)) {
      if (typeof value === 'string') expect(`${key}:${value.trim()}`).not.toBe(`${key}:`);
    }
    expect(fil.dispatch.sendOne('ALPHA-1')).toContain('ALPHA-1');
    expect(fil.dispatch.takeCallBody('INC-2026-000012')).toContain('INC-2026-000012');
    expect(fil.dispatch.position(2, 5)).toBe('2 sa 5');
  });

  it('English ordinal choices read naturally', () => {
    expect(en.dispatch.nthChoice(2)).toBe('2nd choice');
    expect(en.dispatch.nthChoice(3)).toBe('3rd choice');
    expect(en.dispatch.nthChoice(4)).toBe('4th choice');
    expect(en.dispatch.nthChoice(11)).toBe('11th choice');
    expect(en.dispatch.nthChoice(21)).toBe('21st choice');
  });
});
