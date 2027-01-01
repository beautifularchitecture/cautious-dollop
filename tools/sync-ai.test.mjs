import { expect, it } from 'vitest';
import { copies, differences } from './sync-ai.mjs';

it('gives Copilot and OpenCode the same skills, agents and rules as Claude Code', () => {
  expect(copies().size).toBeGreaterThan(0);
  expect(differences(), 'Run "npm run sync:ai"').toEqual([]);
});
