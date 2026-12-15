import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { initialEconomyState } from './economy';
import {
  enterHuman,
  newCampaign,
  originsReady,
  validCampaign,
} from './campaign';
import {
  createBackup,
  createCampaignSave,
  loadSave,
  saveToString,
  validateSaveData,
} from './save';
import { adoptPolicy } from './policyModel';
import type { TrainingJob, Evaluation } from './learning';

const colony = () => structuredClone(initialEconomyState);
const rawLegacy = (economy = colony()) =>
  saveToString({ schemaVersion: 1, timestamp: 1, economy });

describe('campaign migration and chapter ownership', () => {
  it('gates a fresh transition on all three investments and creates only one human camp', () => {
    const state = colony(),
      campaign = newCampaign();
    expect(enterHuman(campaign, state)).toBe(campaign);
    state.structures = { membrane: 1, ribosome: 1 };
    expect(originsReady(campaign, state)).toBe(false);
    state.structures.colony = 1;
    const before = structuredClone(state);
    const first = enterHuman(campaign, state);
    expect(first.activeChapter).toBe('human');
    expect(first.human!.resources.population).toBe(6);
    expect(first.human!.resources.food).toBe(60);
    expect(state).toEqual(before);
    expect(enterHuman(first, state)).toBe(first);
    first.human!.resources.food = 12;
    const restored = loadSave(
      saveToString(
        createCampaignSave(state, { ...first, activeChapter: 'origins' }),
      ),
    );
    expect(
      enterHuman(restored.campaign, restored.economy).human!.resources.food,
    ).toBe(12);
    expect(restored.campaign.human!.resources.population).toBe(6);
  });
  it('marks schema1 as legacy and lets existing players continue without grinding the new route', () => {
    const old = colony();
    old.structures = { future_structure: 4 };
    old.upgrades = { archived_upgrade: true };
    old.events = { archived_milestone: true };
    old.history = [
      { message: 'An old discovery', kind: 'milestone', time: null },
    ];
    old.simulationSeconds = 123;
    old.remainderMs = 137;
    const migrated = loadSave(rawLegacy(old));
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.campaign.originRoute).toBe('legacy');
    expect(migrated.campaign.human).toBeNull();
    expect(migrated.economy).toEqual(old);
    expect(originsReady(migrated.campaign, migrated.economy)).toBe(true);
    expect(loadSave(saveToString(migrated))).toEqual(migrated);
    expect(loadSave(rawLegacy(old)).campaign.human).toBeNull();
  });
  it('preserves a genuinely qualified learned model, previous slot, surveys and history across migration and transition', () => {
    const evidence = JSON.parse(
      readFileSync('docs/evidence/learning-v3-holdout.json', 'utf8'),
    ) as { results: { name: string; job: TrainingJob; report: Evaluation }[] };
    const measured = evidence.results.find((r) => r.name === 'sustainable')!;
    const active = adoptPolicy(
      measured.job.snapshot,
      measured.job.learner,
      measured.report.evidence,
    );
    expect(active.habitat!.mode).toBe('learned');
    active.previousLearnedPolicy = structuredClone(active.learnedPolicy!);
    active.simulationSeconds = 0;
    active.history = [
      { message: 'Preserved field history', kind: 'habitat', time: 42 },
    ];
    const loaded = loadSave(rawLegacy(active));
    const entered = createCampaignSave(
      loaded.economy,
      enterHuman(loaded.campaign, loaded.economy),
    );
    expect(loadSave(saveToString(entered)).economy).toEqual(active);
    expect(entered.campaign.human).not.toHaveProperty('learnedPolicy');
    const backup = createBackup(entered);
    backup.campaign.human!.resources.food = 1;
    backup.economy.learnedPolicy!.model = structuredClone(
      backup.economy.previousLearnedPolicy!.model,
    );
    backup.economy.history![0]!.message = 'changed';
    expect(entered.campaign.human!.resources.food).toBe(60);
    expect(entered.economy.history![0]!.message).toBe(
      'Preserved field history',
    );
  });
  it('rejects unsupported or incomplete saves and impossible human allocations atomically', () => {
    const next = createCampaignSave(
      colony(),
      enterHuman(newCampaign(true), colony()),
    );
    for (const change of [
      (v: typeof next) => {
        v.schemaVersion = 99 as 2;
      },
      (v: typeof next) => {
        delete (v as Partial<typeof next>).campaign;
      },
      (v: typeof next) => {
        v.campaign.human = null;
      },
      (v: typeof next) => {
        v.campaign.originsComplete = false;
      },
      (v: typeof next) => {
        v.campaign.human!.workers.foraging = 100;
      },
      (v: typeof next) => {
        v.campaign.human!.resources.food = Infinity;
      },
      (v: typeof next) => {
        v.campaign.human!.resources.population = 6.5;
      },
      (v: typeof next) => {
        v.campaign.human!.remainderMs = 250;
      },
      (v: typeof next) => {
        v.campaign.human!.arrivalProgressMs = 45000;
      },
      (v: typeof next) => {
        v.campaign.human!.discoveries = [] as never;
      },
    ]) {
      const corrupt = structuredClone(next);
      change(corrupt);
      expect(validateSaveData(corrupt)).toBe(false);
      expect(() => loadSave(saveToString(corrupt))).toThrow();
    }
    expect(
      validCampaign({
        ...newCampaign(),
        activeChapter: { toString: () => 'origins' },
      }),
    ).toBe(false);
    expect(
      validateSaveData({
        schemaVersion: 1,
        timestamp: 1,
        economy: colony(),
        campaign: newCampaign(),
      }),
    ).toBe(false);
    expect(next.campaign.human!.resources.food).toBe(60);
  });
});
