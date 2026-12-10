// node tools/check-bonuses.cjs — dotes, conjuros y objetos generan sus efectos, y se van con su origen.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');

const records = {
  'Iron Will': [{ target: 'will', type: 'untyped', formula: '+2', condition: null }],
  'Point-Blank Shot': ['attack', 'damage'].map(target => ({ target, type: 'untyped', formula: '+1', condition: 'a 30 pies' })),
  Heroism: [{ target: 'allSavingThrows', type: 'morale', formula: '+2', condition: null }],
  'Cloak of Resistance +1': [{ target: 'allSavingThrows', type: 'resist', formula: '1', source: 'foundry-structured' }],
};
let requests = 0;
global.fetch = async url => {
  requests++;
  const data = ['feats', 'spells', 'items'].flatMap(kind => (new URL(url).searchParams.get(kind) ?? '')
    .split('|').filter(Boolean).map(name => ({ kind, name, bonuses: records[name] ?? [] })));
  return { ok: true, json: async () => ({ data }) };
};
const { CombatRules, CombatData, PathfinderApi } = new Function(
  ['party.js', 'bard-rules.js', 'combat-rules.js', 'combat-data.js', 'pathfinder-api.js'].map(src).join('\n') +
  '\nreturn { CombatRules, CombatData, PathfinderApi };')();

(async () => {
  const character = {
    className: 'Investigator', level: 8, wisdom: 10,
    feats: [{ name: 'Iron Will' }, { name: 'Point-Blank Shot' }],
    investigator: { formulae: [{ name: 'Heroism' }] },
    inventory: [{ id: 'c1', name: 'Cloak of Resistance +1', equipped: true }],
  };
  assert(PathfinderApi.applyBonuses(character, await PathfinderApi.findBonuses(character)));
  assert.strictEqual(requests, 1, 'una sola consulta');
  assert.deepStrictEqual(character.effects.map(effect => effect.active), [true, false, false, true]);
  assert(CombatData.validate({ effects: character.effects }));
  // Voluntad: base 6 + Iron Will 2 + capa 1; Iron Will no se cuenta dos veces.
  assert.strictEqual(CombatRules.sheet(character).saving.will.total, 9);
  assert(!PathfinderApi.applyBonuses(character, await PathfinderApi.findBonuses(character)), 'no repite');
  character.feats = [];
  assert(PathfinderApi.applyBonuses(character, await PathfinderApi.findBonuses(character)));
  assert.deepStrictEqual(character.effects.map(effect => effect.source), ['Heroism', 'Cloak of Resistance +1']);
  console.log('ok');
})();
