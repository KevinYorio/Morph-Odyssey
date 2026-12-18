import { describe, expect, it } from 'vitest';
import { awardCampaignAchievements, awardEndlessAchievements, ACHIEVEMENTS } from '../../src/core/achievements';
import { completeLevel, NEW_SAVE } from '../../src/persistence/save';

describe('logros locales', () => {
  it('cataloga los hitos de cada mundo, forma, rango y supervivencia', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThan(40);
    expect(ACHIEVEMENTS.some(({ id }) => id === 'form-mastery-split')).toBe(true);
    expect(ACHIEVEMENTS.some(({ id }) => id === 'world-19-apprentice')).toBe(true);
  });

  it('concede maestría de forma y mundo de forma idempotente', () => {
    let save = NEW_SAVE;
    for (const levelId of ['w01-l01', 'w01-l02', 'w01-l03']) save = completeLevel(save, levelId, { bestMs: 20_000, rank: 'S' });
    save = awardCampaignAchievements(save, { levelId: 'w01-l03', rank: 'S', formsUsed: ['normal', 'spring'], improvedRecord: true });
    save = awardCampaignAchievements(save, { levelId: 'w01-l03', rank: 'S', formsUsed: ['normal', 'spring'], improvedRecord: false });
    expect(save.achievements).toContain('world-01-apprentice');
    expect(save.achievements).toContain('forest-master');
    expect(save.achievements).toContain('form-mastery-spring');
    expect(save.achievements).toContain('new-campaign-record');
    expect(save.achievements.filter((id) => id === 'form-mastery-spring')).toHaveLength(1);
  });

  it('premia umbrales de supervivencia y récord mejorado sin duplicados', () => {
    let save = awardEndlessAchievements(NEW_SAVE, 610_000, true);
    save = awardEndlessAchievements(save, 610_000, false);
    expect(save.achievements).toContain('survive-1m');
    expect(save.achievements).toContain('survive-5m');
    expect(save.achievements).toContain('survive-10m');
    expect(save.achievements.filter((id) => id === 'endless-record')).toHaveLength(1);
  });
});
