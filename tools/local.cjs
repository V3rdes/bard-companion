// node tools/local.cjs — la app en http://127.0.0.1:8080 sin cuenta ni campaña compartida.
// Guarda solo en este navegador y arranca con un Investigator de prueba; no toca la ficha de la mesa.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

const boot = `'use strict';
const repository = LocalRepository.create();
if (!localStorage.getItem('bard-companion:save:v2')) {
  const state = SaveState.fresh();
  const formula = (name, level, school) => ({ id: name.toLowerCase().replace(/[^a-z0-9]/g, ''), name, level, school,
    description: 'Descripción de prueba de ' + name + ', lo bastante larga como para ver cómo se corta el texto dentro de cada celda de la grilla.' });
  Object.assign(state.characters[0], {
    name: 'Aldric (prueba)', className: 'Investigator', archetypes: 'Steel Hound', level: 8,
    strength: 9, hpMax: 76, hpCurrent: 76, dexterity: 14, constitution: 18, intelligence: 18, wisdom: 12, cha: 10, spells: [],
    investigator: { formulae: [formula('Cure Light Wounds', 1, 'Conjuración'), formula('Shield', 1, 'Abjuración'),
      formula('True Strike', 1, 'Adivinación'), formula('Barkskin', 2, 'Transmutación'),
      formula('Invisibility', 2, 'Ilusión'), formula('Haste', 3, 'Transmutación'), formula('Heroism', 3, 'Encantamiento')] },
  });
  state.activeCharacter = state.characters[0].id;
  repository.load();
  repository.save(state);
}
document.getElementById('app-workspace').hidden = false;
document.getElementById('save-location') && (document.getElementById('save-location').textContent = 'Prueba local');
BardUI.mount(repository);
`;

http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (url.pathname === '/local-boot.js') {
    return response.writeHead(200, { 'Content-Type': types['.js'] }).end(boot);
  }
  const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !types[path.extname(file)]) {
    return response.writeHead(404).end('No encontrado');
  }
  let body = fs.readFileSync(file);
  if (url.pathname === '/') body = String(body).replace('./src/app.js', './local-boot.js');
  response.writeHead(200, { 'Content-Type': types[path.extname(file)] + '; charset=utf-8', 'Cache-Control': 'no-store' }).end(body);
}).listen(8080, '127.0.0.1', () => console.log('http://127.0.0.1:8080'));
