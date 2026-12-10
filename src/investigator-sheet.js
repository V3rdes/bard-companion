// Hoja del Investigator (arquetipo Steel Hound) dentro de la app de la mesa.
// La app la muestra en lugar de la vista de conjuros cuando el personaje es Investigator; usa la misma barra
// (perfil, combate, equipo, efectos, nivel) y el mismo guardado en la campaña. Lo propio del Investigator
// (fórmulas, extractos preparados, talentos, grit, deeds…) vive en character.investigator.
// Mecánicas verificadas contra Archives of Nethys (Advanced Class Guide / Ultimate Combat).
const InvestigatorSheet = (() => {
  'use strict';

  const API_BASE = 'https://api-pathfinder1e.vercel.app';
  const MARKUP = `  <div id="legacy-import" class="info-panel hidden"></div>
  <section class="dash" aria-label="Resumen">
    <div class="card"><div class="smalllabel">Nivel</div><div class="hero-number" id="s-level">4</div><div class="smalllabel" id="s-class">Investigator</div></div>
    <div class="card"><div class="smalllabel">Fórmulas conocidas</div><div class="hero-number" id="s-known">0</div><div class="smalllabel" id="s-known-max">sin límite</div></div>
    <div class="card"><div class="smalllabel">Extractos hoy</div><div class="hero-number" id="s-extracts-left">0</div><div class="smalllabel">sin contar trucos</div></div>
    <div class="card"><div class="smalllabel">Inteligencia</div><div class="hero-number" id="s-int">0</div><div class="smalllabel" id="s-int-mod"></div></div>
    <div class="card"><div class="smalllabel">Grit</div><div class="hero-number" id="s-grit">0</div><div class="smalllabel" id="s-grit-max">de 0 máx.</div></div>
  </section>

  <p id="s-hp" class="muted" style="margin:6px 0"></p>
  <div class="info-panel">CD de extracto = 10 + nivel + mod. Int (con efectos, p. ej. una diadema). Inspiración, grit y Trapfinding se recalculan solos al cambiar nivel/Int/Sab.</div>

  <details style="margin-top:28px">
    <summary class="section-title" style="cursor:pointer">Aptitudes de clase</summary>
    <p class="muted" style="font-size:12px">📌 Datos fijos: la API no tiene aptitudes de clase. Fuente: Archives of Nethys (Investigator y Steel Hound, Advanced Class Guide).</p>
    <section class="entries" id="feature-list" style="margin-top:11px"></section>
    <p class="muted" id="feature-next" style="font-size:12px"></p>
  </details>

  <div class="headrow"><h2 class="section-title">Extractos por día</h2><button class="btn sm" id="rest">↻ Descanso diario</button></div>
  <section id="slot-grid" class="slot-grid" aria-label="Extractos restantes por nivel"></section>
  <p class="smalllabel" id="last-rest"></p>

  <div class="headrow" style="margin-top:28px"><h2 class="section-title">Extractos preparados</h2><button class="btn sm primary" id="prepare">⚗ Preparar extracto</button></div>
  <p class="muted" style="font-size:12px;margin-top:0">Dorado = preparado, verde = espacio libre para mezclar en el momento (1 minuto). Un extracto dura 1 día y después pierde su efecto: los que no uses <b>no pasan al día siguiente</b> y el descanso los borra.</p>
  <section class="entries" id="prepared-list"></section>

  <div class="headrow" style="margin-top:28px"><h2 class="section-title">Fórmulas conocidas</h2><div class="row">
    <button class="btn sm" id="search-api">🔎 Buscar en API Pathfinder 1e</button>
    <button class="btn primary sm" id="add-manual">＋ Agregar manual</button>
  </div></div>
  <div id="known-reminder" class="info-panel hidden"></div>
  <div class="toolbar"><input id="formula-search" class="search" type="search" placeholder="Buscar fórmula, efecto o escuela…" /><nav class="filters" id="filters" aria-label="Filtrar por nivel"></nav></div>
  <section class="entries" id="formula-list"></section>

  <div class="headrow" style="margin-top:28px"><h2 class="section-title">Inspiración</h2></div>
  <div class="info-panel" id="insp-info"></div>
  <div class="card">
    <div class="pool">
      <div><div class="smalllabel">Disponible</div><div class="hero-number" id="insp-left">0</div></div>
      <div><div class="smalllabel">Máximo</div><div class="hero-number" id="insp-max">0</div></div>
    </div>
    <div class="row">
      <button class="btn sm" id="insp-spend-1">Gastar 1 (+<span class="insp-die">1d6</span> a una prueba)</button>
      <button class="btn sm" id="insp-spend-2">Gastar <span id="insp-combat-cost">2</span> (+<span class="insp-die">1d6</span> a ataque/salvación)</button>
      <button class="btn sm ghost" id="insp-restore">↻ Restaurar todo</button>
    </div>
  </div>

  <details style="margin-top:28px">
    <summary class="section-title" style="cursor:pointer">Talentos de investigador</summary>
  <div class="row" style="margin:11px 0 9px"><button class="btn sm primary" id="add-talent">＋ Elegir talento</button></div>
  <p class="muted" id="talent-count" style="margin:0 0 9px"></p>
  <p class="muted" style="font-size:12px;margin:0 0 9px" id="talent-origin">Cargando talentos de la API…</p>
  <section class="entries" id="talent-list"></section>
  </details>

  <details style="margin-top:28px">
    <summary class="section-title" style="cursor:pointer">Grit &amp; Deeds (Packing Heat)</summary>
  <div class="card">
    <div class="pool">
      <div><div class="smalllabel">Grit actual</div><div class="hero-number" id="grit-left-2">0</div></div>
      <div><div class="smalllabel" id="grit-max-label">Máximo (mod. Sab, mín. 1)</div><div class="hero-number" id="grit-max-2">0</div></div>
    </div>
    <div class="row">
      <button class="btn sm" id="grit-spend">Gastar 1 grit</button>
      <button class="btn sm" id="grit-gain">+1 grit (recuperado en combate)</button>
    </div>
    <section class="entries" id="api-feats" style="margin-top:12px"></section>
    <p class="muted" style="font-size:12px;margin:10px 0 0" id="deed-origin">📌 Deeds: cargando de la API…</p>
    <div class="field" style="margin-top:12px"><label for="deed1">Deed de nivel 1 (Amateur Gunslinger)</label><select id="deed1"></select></div>
    <div class="field" style="margin-top:12px" id="talented-shot-field" hidden><label for="deed-talented">Talented Shot: agregar deed (ocupa un talento)</label><select id="deed-talented"></select></div>
    <section class="entries" id="deed-list" style="margin-top:10px"></section>
    <div class="field" style="margin-top:12px">
      <label for="deeds">Notas de deeds</label>
      <textarea id="deeds" rows="3" placeholder="Ej.: Deadeye (1er nivel, via Amateur Gunslinger); Blind Shot (Su, nivel 4, Shot in the Dark) — 1 grit: ignora % de fallo por ocultación con armas de fuego hasta el final del turno."></textarea>
    </div>
    <p class="muted" style="font-size:12px;margin-top:8px">Packing Heat (nivel 2, reemplaza Poison Lore): Amateur Gunslinger + Gunsmithing como dotes de bonificación, más una pistola/rifle abollado. Resistencia a veneno NO se reemplaza (+2 a nivel 2, +4 a 5, +6 a 8, inmune a 11).</p>
  </div>
  </details>

  <details style="margin-top:28px">
    <summary class="section-title" style="cursor:pointer">Studied Combat / Studied Strike</summary>
  <div class="card">
    <div class="field"><label for="studied-target">Objetivo estudiado</label><input id="studied-target" placeholder="Nombre del enemigo" /></div>
    <div class="info-panel" id="studied-bonus-info"></div>
  </div>
  </details>`;
  const STYLE = `.investigator-sheet .pool{display:grid;grid-template-columns:repeat(2,1fr);gap:9px;margin-bottom:10px}
.investigator-sheet .entries{display:grid;gap:9px}
.investigator-sheet .entry{display:grid;grid-template-columns:1fr auto;gap:9px;align-items:center;border:1px solid #36465c;background:rgba(23,35,54,.97);padding:12px 13px;border-radius:13px}
.investigator-sheet .entry h3{margin:0;font-size:15px}.investigator-sheet .entry small{display:block;color:var(--muted,#b2bdcc);font-size:12px;margin-top:2px}
.investigator-sheet .pip.prep{background:var(--gold,#edc886)}
.investigator-modal .entry{display:grid;grid-template-columns:1fr auto;gap:9px;align-items:center;border:1px solid #36465c;padding:10px 12px;border-radius:13px}
.investigator-modal .entry h3{margin:0}.investigator-modal .entry small{display:block;color:var(--muted,#b2bdcc);font-size:12px;margin-top:2px}`;

  const handles = c => Boolean(c) && (/^(investigator|investigador)\b/i.test(String(c.className ?? '').trim()) || Boolean(c.investigator));
  const mod = score => Math.floor((score - 10) / 2);
  const strip = v => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const norm = v => String(v ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const BASE_SLOTS={1:[1,0,0,0,0,0],2:[2,0,0,0,0,0],3:[3,0,0,0,0,0],4:[3,1,0,0,0,0],5:[4,2,0,0,0,0],6:[4,3,0,0,0,0],7:[4,3,1,0,0,0],8:[4,4,2,0,0,0],9:[5,4,3,0,0,0],10:[5,4,3,1,0,0],11:[5,4,4,2,0,0],12:[5,5,4,3,0,0],13:[5,5,4,3,1,0],14:[5,5,4,4,2,0],15:[5,5,5,4,3,0],16:[5,5,5,4,3,1],17:[5,5,5,4,4,2],18:[5,5,5,5,4,3],19:[5,5,5,5,5,4],20:[5,5,5,5,5,5]};

  async function apiGet(path, params = {}) {
    const url = new URL(API_BASE + path);
    Object.entries(params).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, v));
    // La API responde con max-age=3600: no-cache evita resultados viejos después de que se actualiza.
    const res = await fetch(url, { cache: 'no-cache' });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) throw new Error(body?.error || `La API respondió ${res.status}`);
    return body;
  }

  // Reglas del Investigator para los cálculos de combate: ataque base 3/4, Reflejos y Voluntad buenas, más las
  // dotes con un bonificador fijo e incondicional (las condicionales van en Efectos). Solo para Investigators.
  const FEAT_EFFECTS={'improved initiative':[['initiative','untyped',4]],'iron will':[['will','untyped',2]],'lightning reflexes':[['reflex','untyped',2]],'great fortitude':[['fortitude','untyped',2]],'dodge':[['ac','dodge',1]]};
  const baseSheet = CombatRules.sheet;
  CombatRules.sheet = c => {
    if (!handles(c)) return baseSheet(c);
    const L = c.level, o = c.combat ?? {}, pick = (k, v) => o[k] ?? v;
    const featEffects = (c.feats ?? []).flatMap(f => (FEAT_EFFECTS[norm(f.name)] ?? []).length ? [{ name: f.name, sourceKind: 'feat', source: f.name, active: true, modifiers: FEAT_EFFECTS[norm(f.name)].map(([target, type, value]) => ({ target, type, value })) }] : []);
    return baseSheet({ ...c, effects: [...(c.effects ?? []), ...featEffects], combat: { ...o, bab: pick('bab', Math.floor(L * 3 / 4)), fortitude: pick('fortitude', Math.floor(L / 3)), reflex: pick('reflex', 2 + Math.floor(L / 2)), will: pick('will', 2 + Math.floor(L / 2)) } });
  };

  function create({ root, modal, closeModal, esc, toast, save: saveCharacter }) {
    let c = null;
    let state = null;
    let filter = '', levelFilter = 'all';
    let apiTalents = null, apiDeeds = null, pendingEffect = null;
    const visible = () => Boolean(c) && !root.classList.contains('hidden');
    const el = id => root.querySelector('#' + id) ?? document.getElementById(id);
    const save = message => saveCharacter(message);

    root.classList.add('investigator-sheet');
    root.innerHTML = MARKUP;
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.appendChild(style);

    // Vista de la ficha con los nombres que usa el resto del código: nivel, Int, Sab, espacios y descanso son los
    // campos normales del personaje; todo lo demás se guarda en character.investigator.
    const OWN = { name: 'name', level: 'level', int: 'intelligence', wis: 'wisdom', spent: 'spent', lastRest: 'lastRest' };
    function bind(character) {
      c = character;
      const inv = c.investigator && typeof c.investigator === 'object' ? c.investigator : (c.investigator = {});
      if (!c.spent || typeof c.spent !== 'object') c.spent = {};
      state = new Proxy(inv, {
        get: (t, k) => k === 'sheet' ? c : k === 'int' ? c.intelligence ?? 10 : k === 'wis' ? c.wisdom ?? 10 : k in OWN ? c[OWN[k]] : t[k],
        set: (t, k, v) => { if (k in OWN) c[OWN[k]] = v; else t[k] = v; return true; },
      });
      for (const key of ['formulae', 'prepared', 'talents', 'talentedDeeds']) if (!Array.isArray(inv[key])) inv[key] = [];
      if (!inv.apiFeats || typeof inv.apiFeats !== 'object') inv.apiFeats = {};
      inv.inspirationSpent ??= 0; inv.gritSpent ??= 0; inv.deeds ??= ''; inv.studiedTarget ??= '';
      inv.deed = { deadeye: 'gunslinger-deadeye', dodge: 'gunslinger-gunslinger-s-dodge', quickclear: 'gunslinger-quick-clear' }[inv.deed] ?? inv.deed ?? '';
    }
    const sheet = () => c;
    function intScore(){return CombatRules.sheet(sheet()).scores.intelligence.total??state.int}
    const intMod=()=>mod(intScore());

    // Dotes (/api/feats) y deeds de pistolero (/api/talents) vienen de la API; las aptitudes de clase son fijas.
    const API_FEATS=['Amateur Gunslinger','Gunsmithing','Extra Grit','Rapid Reload'];
    const FEAT_FALLBACK={'Amateur Gunslinger':'Grit (1 al empezar el día, máximo = mod. Sab, mín. 1) y un deed de pistolero de nivel 1.','Gunsmithing':'Fabricar y reparar armas de fuego y munición.'};
    let featsLoading = false;
    async function loadApiFeats(){
      if (featsLoading || !c) return;
      const missing = API_FEATS.filter(n => !state.apiFeats[n]);
      if (!missing.length) return;
      featsLoading = true;
      const found = {};
      for (const name of missing) {
        try{const {data}=await PathfinderApi.searchFeats(name);const f=data.find(x=>x.name.toLowerCase()===name.toLowerCase());
          if(f)found[name]={benefit:strip(f.benefit),prerequisites:strip(f.prerequisites),source:f.source??'',url:f.source_url??''}}
        catch(_){/* sin conexión: queda el texto fijo, marcado en pantalla */}
      }
      featsLoading = false;
      if (c && Object.keys(found).length) { Object.assign(state.apiFeats, found); save(); }
    }
    const featApiName=name=>name.replace(/ \(dote.*$/,'');

    function totalExtracts(l){const base=BASE_SLOTS[state.level]?.[l-1]||0;if(!base)return 0;const m=intMod();return base+((m>=l)?(1+Math.floor((m-l)/4)):0)}
    function remaining(l){return Math.max(0,totalExtracts(l)-(state.spent[l]||0))}
    function preparedAt(l){return state.prepared.filter(p=>p.level===l).length}
    function openSlots(l){return Math.max(0,remaining(l)-preparedAt(l))}
    function setSpent(l,d){state.spent={...state.spent,[l]:Math.max(0,Math.min(totalExtracts(l),(state.spent[l]||0)+d))};save()}
    // Investigator (ACG p.30) + Steel Hound (ACG p.103)
    const FEATURES=[
      [1,'Alquimia (Alchemy)',()=>`Prepara extractos (ver abajo). +${state.level} a Artesanía (alquimia) para objetos alquímicos; identifica pociones como con detectar magia.`],
      [1,'Inspiración (Inspiration)',()=>`Reserva de ${inspirationMax()} por día. +${inspirationDie()} a una prueba de habilidad o característica (1 uso). Sin gastar: ${freeInspiration().join('; ')}. Ataque o salvación: ${combatInspirationCost()} uso(s).`],
      [1,'Buscar trampas (Trapfinding)',()=>`+${trapfindingBonus()} a Percepción para encontrar trampas y a Inutilizar mecanismo; puede desactivar trampas mágicas.`],
      [1,'Competencias (Steel Hound)',()=>'Armas sencillas, estoque, cachiporra y un tipo de arma de fuego; armadura ligera; sin escudos. Reemplaza las competencias normales.'],
      [2,'Packing Heat (reemplaza Saber de venenos)',()=>'Dotes adicionales Amateur Gunslinger y Gunsmithing, más un arma de fuego abollada como la del pistolero.'],
      [2,'Resistencia a venenos',()=>state.level>=11?'Inmune a venenos.':`+${state.level>=8?6:state.level>=5?4:2} a salvaciones contra veneno (+4 a nivel 5, +6 a 8, inmune a 11).`],
      [3,'Talentos de investigador',()=>{const n=Math.floor((state.level-1)/2);return `Tenés ${n} talento(s) (uno cada 2 niveles desde el 3). Steel Hound puede tomar Extra Grit o Rapid Reload en lugar de un talento.`}],
      [3,'Recuerdo agudo (Keen recollection)',()=>'Puede hacer cualquier prueba de Conocimiento sin estar entrenado.'],
      [3,'Sentido de trampas (Trap sense)',()=>{const b=Math.min(6,Math.floor(state.level/3));return `+${b} a Reflejos contra trampas y +${b} de esquiva a la CA contra ataques de trampas.`}],
      [4,'Studied combat / Studied strike',()=>`+${studiedBonus()} de perspicacia a ataque y daño cuerpo a cuerpo contra el objetivo estudiado; golpe estudiado +${studiedStrikeDice()}d6 de precisión. Detalle más abajo.`],
      [4,'Shot in the Dark → Blind Shot (reemplaza Alquimia rápida)',()=>'1 grit: ignora la probabilidad de fallo por ocultación con armas de fuego hasta el final del turno (no te deja ver al objetivo).'],
      [11,'Talented Shot',()=>`Puede tomar un deed de pistolero de nivel ${state.level-4} o menos en lugar de un talento.`],
      [20,'Inspiración verdadera (True inspiration)',()=>'Inspiración gratis en todas las pruebas de habilidad y característica; el dado pasa a 2d6 (2d8 con Amazing Inspiration).'],
    ];
    // Misma CD que los conjuros del bardo (CombatRules.spellDC): 10 + nivel + mod. Int, más los efectos sobre
    // «CD de conjuros» o la de una escuela y Spell Focus (Encantamiento) si está marcado en el perfil.
    const SCHOOLS={abjuration:'Abjuración',conjuration:'Conjuración',divination:'Adivinación',enchantment:'Encantamiento',evocation:'Evocación',illusion:'Ilusión',necromancy:'Nigromancia',transmutation:'Transmutación'};
    function extractDC(level,school=''){
      const name=SCHOOLS[String(school).trim().toLowerCase().split(/[\s(]/)[0]]??school;
      return CombatRules.spellDC({...c,spellMode:'manual',castingAbility:'intelligence'},{l:level,save:'',school:name})?.total??10+level+intMod();
    }
    // Fórmulas gratis por nivel (2 + mod. Int a nivel 1, +1 por nivel). No hay tope: se pueden copiar más de libros
    // de alquimista/investigador o del libro de un mago (ACG, Alchemy).
    function freeFormulae(){return Math.max(2,2+Math.max(0,intMod()))+(state.level-1)}
    function inspirationMax(){return Math.max(1,Math.floor(state.level/2)+intMod())}
    // Investigator talents (aonprd.com/InvestigatorTalents.aspx) + Steel Hound feat options. [name, min level, prereq, studied*, source, effect]
    const TALENTS=[
      ['Blinding Strike',17,'',1,'ACG 32','Golpe estudiado: ciego permanente si falla Fortaleza; si la supera, deslumbrado 1d4 asaltos.'],
      ['Confusing Strike',19,'',1,'ACG 32','Golpe estudiado: confundido 1d4+1 asaltos si falla Fortaleza (1 asalto si la supera).'],
      ['Deafening Strike',15,'',1,'ACG 32','Golpe estudiado: sordo permanente si falla Fortaleza (1 asalto si la supera).'],
      ['Domino Effect',5,'',1,'Advanced Class Origins 15','Tras dañar con golpe estudiado, acción gratuita para aplicar studied combat a un enemigo adyacente.'],
      ['Iconclastic Strike',13,'',1,'Inner Sea Intrigue 31','Tras el golpe estudiado, romper (sunder) como acción gratuita; reglas especiales para símbolos sagrados y pergaminos divinos.'],
      ['Numerical Strike',5,'',1,"Disciple's Doctrine 17",'1/día, en crítico con golpe estudiado, daño promedio en vez de tirar; +1 uso gastando inspiración.'],
      ['Numerical Strike, Greater',13,'Numerical Strike',1,"Disciple's Doctrine 17",'1/día, en crítico con golpe estudiado, daño máximo; +1 uso gastando inspiración.'],
      ['Numerical Strike, Masterful',17,'Numerical Strike, Greater',1,"Disciple's Doctrine 17",'Ambos Numerical Strike 3/día cada uno sin gastar inspiración.'],
      ['Prolonged Study',13,'',1,'Advanced Class Origins 15','Studied combat dura 2 × mod. Int asaltos (mín. 2) o hasta el golpe estudiado.'],
      ['Repositioning Strike',13,'',1,'ACG 32','Tras el golpe estudiado, reposicionar como acción gratuita sin provocar ataques de oportunidad.'],
      ['Sapping Offensive',5,'',1,'ACG 32','Quien recibe un golpe estudiado no puede hacer ataques de oportunidad durante 1 asalto.'],
      ['Sickening Offensive',7,'',1,'ACG 32','Quien recibe un golpe estudiado queda mareado (sickened) 1 asalto.'],
      ['Silencing Strike',15,'',1,'Inner Sea Intrigue 31','Si falla Fortaleza no puede hablar 1d4+1 asaltos (1 asalto si la supera).'],
      ['Slowing Strike',7,'',1,'Advanced Class Origins 15','Si falla Fortaleza, −5 pies a sus velocidades hasta curarse (curar heridas o Sanar CD 15).'],
      ['Stealing Strike',13,'',1,'ACG 32','Tras el golpe estudiado, robar (steal) como acción gratuita sin provocar ataques de oportunidad.'],
      ['Timed Strike',1,'',1,'Advanced Class Origins 15','El golpe estudiado suma daño igual a los asaltos seguidos que estudiaste al objetivo.'],
      ['Toppling Strike',9,'',1,'ACG 32','Tras el golpe estudiado, derribar como acción gratuita sin provocar ataques de oportunidad.'],
      ['Twilight Talon Improvisation',1,'',1,'Inner Sea Intrigue 31','Golpe estudiado con arma improvisada: truco sucio como acción gratuita (provoca normalmente).'],
      ['Alchemist Discovery',1,'',0,'ACG 32','Un descubrimiento de alquimista usando tu nivel de investigador como nivel de alquimista. Repetible.'],
      ['Amazing Inspiration',7,'',0,'ACG 32','El dado de inspiración pasa a d8 (2d8 a nivel 20).'],
      ['Anathema',1,'',0,'Potions and Poisons 15','Gastando inspiración, un veneno que funciona como anatema contra un tipo de criatura.'],
      ['Applied Engineering',1,'',0,'Advanced Class Origins 15','Inspiración (asalto completo): estudiás un objeto o zona y usás Conocimiento (ingeniería) para Fuerza o Percepción.'],
      ['Atheist Inspiration',1,'',0,'Inner Sea Intrigue 31','Inspiración gratis en salvaciones contra conjuros divinos; cuenta como Divine Defiance.'],
      ['Castling',1,'',0,"Elemental Master's Handbook 9",'La cobertura blanda de criaturas de tu tamaño o mayores cuenta como cobertura (sin Sigilo).'],
      ["Chronicler's Insight",1,'',0,"Adventurer's Guide 146",'Leer una Pathfinder Chronicle y gastar inspiración para un beneficio de horas ligado a Conocimiento.'],
      ['Combat Inspiration',9,'',0,'ACG 32','Inspiración en ataque o salvación cuesta 1 uso en vez de 2.'],
      ['Device Talent',1,'',0,'ACG 32','Usar objeto mágico sin entrenar; si estás entrenado, inspiración gratis en esa habilidad.'],
      ['Didactic Strike',1,'',0,"Adventurer's Guide 147",'Al activar el golpe estudiado, los aliados cercanos ganan daño extra en su primer golpe al objetivo.'],
      ['Effortless Aid',1,'',0,'ACG 32','Ayudar a otro como acción de movimiento; con inspiración, acción rápida.'],
      ['Eidetic Recollection',11,'',0,'ACG 32','Siempre podés elegir 10 en Conocimiento; con inspiración, elegir 20 aun en peligro.'],
      ['Eldritch Conduit',1,'',0,'Magic Tactics Toolbox 7','Asalto completo: usar dos pociones, varitas o pergaminos y obtener un efecto con el nivel de lanzador del otro.'],
      ['Empathy',5,'',0,'ACG 32','Tirás dos d20 en Averiguar intenciones y te quedás el mayor; 1/día con inspiración, detectar pensamientos superficiales.'],
      ['Expanded Inspiration',1,'',0,'ACG 32','Inspiración gratis en Diplomacia, Sanar, Percepción, Profesión y Averiguar intenciones (si estás entrenado).'],
      ['Extra Earthcraft',1,'Earthcraft',0,"Elemental Master's Handbook 9",'2 puntos de earthcraft adicionales por día.'],
      ['False Spellcaster',1,'',0,'Inner Sea Intrigue 31','Aplicar extractos como aceites para fingir que lanzás conjuros (Engañar contra Conocimiento de conjuros).'],
      ['Favored Beat',1,'',0,'Inner Sea Intrigue 31','Renombre (talento social de vigilante) en una comunidad; ciertos talentos sociales como talentos de investigador.'],
      ['Fortified Position',1,'',0,"Elemental Master's Handbook 9",'Cuando la cobertura te da bonificador a Reflejos, ganás el mismo a Fortaleza.'],
      ['Greater Anathema',1,'Anathema',0,'Potions and Poisons 15','Anatema más fuerte (reducción 10, afecta RD y regeneración); puede apuntar a una criatura concreta con +2 a la CD.'],
      ['Greater Combat Inspiration',19,'Combat Inspiration',0,'ACG 32','Con un tipo de arma elegido, combat inspiration no gasta usos mientras tengas al menos 1.'],
      ['Hidden Agendas',11,'',0,'ACG 32','Dos dados de inspiración en Engañar (mensajes secretos) o Lingüística (falsificar); inspiración gratis en salvaciones contra adivinación.'],
      ['Inspirational Expertise',7,'',0,'ACG 32','Tras identificar un monstruo con Conocimiento, inspiración (rápida): aliados +4 de perspicacia a atacarlo 1 asalto.'],
      ['Inspired Alertness',1,'',0,'ACG 32','Gastá inspiración para no quedar desprevenido (sin acción, estando consciente).'],
      ['Inspired Intelligence',1,'',0,'ACG 32','Inspiración gratis en Conocimiento, Lingüística y Conocimiento de conjuros, incluso sin entrenar.'],
      ['Inspired Intimidator',1,'Entrenado en Intimidar',0,'ACG 32','Tras desmoralizar, cada inspiración gastada suma 5 a la duración.'],
      ['Item Lore',7,'',0,'ACG 32','Conocimiento de conjuros para identificar propiedades y palabras de mando sin detectar magia.'],
      ['Just a Face in the Crowd',1,'',0,'Magic Tactics Toolbox 7','+½ nivel a Disfrazarse y Percepción con 10+ criaturas de tu tamaño a 30 pies.'],
      ['Lingering Venom',5,'',0,'Potions and Poisons 15','Tus venenos necesitan una salvación exitosa más para curarse.'],
      ['Numerical Alchemy',1,'',0,"Disciple's Doctrine 17",'Gastando inspiración, mezclás un extracto en 1 asalto en vez de 1 minuto.'],
      ['Numerical Alchemy, Greater',11,'Numerical Alchemy',0,"Disciple's Doctrine 17",'Gastando inspiración, mezclás un extracto como acción estándar.'],
      ['Occult Dungeoneer',1,'',0,'Magic Tactics Toolbox 7','Usar ciertos objetos de desencadenamiento o finalización como detectar puertas secretas, trampas, apertura, etc.'],
      ['One of Those Faces',1,'Ciertos rasgos de trasfondo',0,"Spymaster's Handbook 21",'Disfrazarse (SLA) diario en bloques de 10 minutos, hasta 10 min por nivel.'],
      ['Perceptive Tracking',1,'Entrenado en Percepción',0,'ACG 32','Usar Percepción en vez de Supervivencia para rastrear.'],
      ['Quick Study',1,'',0,'ACG 32','Studied combat como acción rápida en vez de movimiento.'],
      ['Rogue Talent',1,'Los del talento elegido',0,'ACG 32','Un talento de pícaro de la lista en lugar de un talento de investigador. Repetible.'],
      ['Scrying Familiarity',1,'',0,"Spymaster's Handbook 23",'Tirás dos veces contra escudriñamiento y sus sensores; Sigilo puede evitar sensores.'],
      ['Spell Storing',1,'1 rango en Usar objeto mágico',0,'Magic Tactics Toolbox 7','Guardás un conjuro inofensivo de nivel 2 o menos lanzado sobre vos y lo activás después (acción estándar).'],
      ['Studied Defense',9,'',0,'ACG 32','El bonificador de studied combat va a la CA contra el objetivo en vez de al ataque; el daño no cambia.'],
      ['Sustained Inspirational Expertise',11,'Inspirational Expertise',0,'Inner Sea Intrigue 31','Inspiración (rápida) para extender el bonificador de expertise 1 asalto; baja 1 por uso.'],
      ['Tenacious Inspiration',13,'',0,'ACG 32','Tirás un dado de inspiración extra y te quedás el mayor.'],
      ['The Whole Time',1,'',0,'Magic Tactics Toolbox 7','Usar ciertos objetos de invisibilidad como invisibilidad mayor, etc.; ocultar el origen de tu ataque con Engañar o Disfrazarse.'],
      ['Unbalancing Trick',1,'',0,"Elemental Master's Handbook 9",'Derribo mejorado gratis; a nivel 6 cumplís los requisitos de Derribo mayor.'],
      ['Unconventional Inspiration',1,'',0,'ACG 32','Elegís una habilidad: inspiración gratis en ella.'],
      ['Underworld Inspiration',1,'',0,'ACG 32','Inspiración gratis en Engañar, Inutilizar mecanismo, Disfrazarse, Intimidar y Juego de manos (si estás entrenado).'],
      ['Extra Grit (dote, Steel Hound)',1,'',0,'Ultimate Combat 100','+2 grit al empezar el día y +2 al máximo de grit. Steel Hound puede tomarla en lugar de un talento.'],
      ['Rapid Reload (dote, Steel Hound)',1,'Competencia con armas de fuego',0,'Ultimate Combat 115','Recargar un arma de fuego elegida: acción de movimiento (una mano) o estándar (dos manos). Sigue provocando.'],
    ];
    const REPEATABLE=new Set(['Alchemist Discovery','Rogue Talent']);
    async function loadApiTalents(){
      try{const {data}=await apiGet('/api/talents',{class:'investigator',kind:'talent',limit:100});apiTalents=data;el('talent-origin').textContent='📌 Talentos desde la API (texto en inglés, con resumen en español). Extra Grit y Rapid Reload vienen de la API de dotes.'}
      catch(_){apiTalents=null;el('talent-origin').textContent='⚠ No pude cargar los talentos de la API: se muestra la lista fija (fuente: aonprd.com/InvestigatorTalents.aspx).'}
      render();
    }
    // {name, level, prereq, studied, source, url, text (API, inglés), es (resumen en español)}
    function allTalents(){
      const fixed=new Map(TALENTS.map(t=>[t[0],t]));
      const fromApi=(apiTalents??[]).map(a=>{const t=fixed.get(a.name);return {name:a.name,level:a.min_level??1,prereq:t?.[2]??'',studied:/studied/i.test(a.group??''),source:a.source??'',url:a.source_url??'',text:strip(a.description),es:t?.[5]??''}});
      const fallback=TALENTS.filter(t=>!apiTalents||t[0].includes('(dote')).map(t=>{const api=state.apiFeats[featApiName(t[0])];return {name:t[0],level:t[1],prereq:t[2],studied:!!t[3],source:api?.source||t[4],url:api?.url??'',text:api?.benefit??'',es:t[5]}});
      return [...fromApi,...fallback];
    }
    const talentInfo=name=>allTalents().find(t=>t.name===name);
    // Amazing Inspiration (ACG 32): d8 en vez de d6; True inspiration (nivel 20) tira dos dados
    function inspirationDie(){return (state.level>=20?'2':'1')+(hasTalent('Amazing Inspiration')?'d8':'d6')+(hasTalent('Tenacious Inspiration')?' (tirás un dado más y te quedás el mayor)':'')}
    const hasTalent=name=>state.talents.some(t=>t.name===name);
    // Las dotes vienen de «Habilidades, dotes y rasgos» (character.feats), con el nombre de la API de dotes
    const featCount=name=>(c.feats??[]).filter(f=>norm(f.name)===norm(name)).length;
    const talentSlots=()=>(state.level>=3?Math.floor((state.level-1)/2):0)+featCount('Extra Investigator Talent');
    const extraGrit=()=>state.talents.filter(t=>t.name.startsWith('Extra Grit')).length+featCount('Extra Grit');
    const combatInspirationCost=()=>hasTalent('Combat Inspiration')?1:2;
    function freeInspiration(){
      const list=['Conocimiento, Lingüística y Conocimiento de conjuros (entrenadas)'];
      if(hasTalent('Inspired Intelligence'))list[0]='Conocimiento, Lingüística y Conocimiento de conjuros (aun sin entrenar)';
      if(hasTalent('Expanded Inspiration'))list.push('Diplomacia, Sanar, Percepción, Profesión y Averiguar intenciones (entrenadas)');
      if(hasTalent('Underworld Inspiration'))list.push('Engañar, Inutilizar mecanismo, Disfrazarse, Intimidar y Juego de manos (entrenadas)');
      if(hasTalent('Device Talent'))list.push('Usar objeto mágico (si estás entrenado; además podés usarla sin entrenar)');
      if(hasTalent('Unconventional Inspiration'))list.push('la habilidad que elegiste con Unconventional Inspiration');
      if(hasTalent('Atheist Inspiration'))list.push('salvaciones contra conjuros divinos');
      if(hasTalent('Hidden Agendas'))list.push('salvaciones contra adivinación');
      if(state.level>=20)return ['todas las pruebas de habilidad y característica (True inspiration)',...list.slice(1).filter(x=>x.startsWith('salvaciones'))];
      return list;
    }
    // Deeds desde la API (/api/talents?class=gunslinger&kind=deed). Los resúmenes en español son ayuda extra;
    // sin conexión quedan estos tres deeds de nivel 1.
    const DEEDS={
      'gunslinger-deadeye':['Deadeye (Ex)','1 grit por incremento de alcance más allá del primero','Más allá del primer incremento, el ataque a distancia va contra CA de toque (el −2 por incremento sigue).'],
      'gunslinger-gunslinger-s-dodge':["Gunslinger's Dodge (Ex)",'1 grit, acción inmediata','Ante un ataque a distancia: te movés 5 pies y +2 a la CA (provoca), o caés tumbado y +4 a la CA. Solo con armadura ligera o media y carga ligera.'],
      'gunslinger-quick-clear':['Quick Clear (Ex)','Necesita 1 grit; gastándolo es acción de movimiento','Quita la condición de roto de un arma de fuego empuñada si vino de un fallo (misfire). Acción estándar.'],
    };
    async function loadApiDeeds(){
      // Los Deeds of Renown no tienen nivel y no se eligen normalmente: quedan afuera.
      try{const {data}=await apiGet('/api/talents',{class:'gunslinger',kind:'deed',limit:100});apiDeeds=data.filter(d=>d.min_level!=null);el('deed-origin').textContent='📌 Deeds desde la API (texto en inglés, con resumen en español donde lo hay).'}
      catch(_){apiDeeds=null;el('deed-origin').textContent='⚠ No pude cargar los deeds de la API: se muestran los 3 de nivel 1 con texto fijo.'}
      render();
    }
    const deedInfo=slug=>{const a=apiDeeds?.find(d=>d.slug===slug);const es=DEEDS[slug];
      return a?{name:a.name+(a.ability_type?` (${a.ability_type})`:''),level:a.min_level,cost:es?.[1]??'',es:es?.[2]??'',text:a.description,source:a.source,url:a.source_url}
        :es?{name:es[0],level:1,cost:es[1],es:es[2],text:'',source:'',url:''}:null};
    const level1Deeds=()=>apiDeeds?apiDeeds.filter(d=>d.min_level===1).map(d=>d.slug):Object.keys(DEEDS);
    const usedTalentSlots=()=>state.talents.length+state.talentedDeeds.length;
    function gritMax(){return Math.max(1,mod(state.wis))+2*extraGrit()}
    function trapfindingBonus(){return Math.max(1,Math.floor(state.level/2))}
    function studiedBonus(){return state.level>=4?Math.floor(state.level/2):0}
    function studiedStrikeDice(){return state.level>=4?1+Math.floor((state.level-4)/2):0}
    const investigatorModal = html => { modal(html, 'Investigator'); el('modal-root').querySelector('.modal')?.classList.add('investigator-modal'); };
    const setValue = (id, value) => { const input = el(id); if (document.activeElement !== input) input.value = value; };

    function render(){
      if (!c) return;
      el('hero-subtitle').textContent=`${state.name} · ${c.className || 'Investigator'}${c.archetypes?' ('+c.archetypes+')':''} · Nivel ${state.level} · Inteligencia ${intScore()}`;
      el('s-int').textContent=intScore();el('s-int-mod').textContent=`mod. ${intMod()>=0?'+':''}${intMod()}${intScore()!==state.int?` · base ${state.int}`:''}`;
      el('s-class').textContent=[c.className||'Investigator',c.ancestry].filter(Boolean).join(' · ');
      const rest=state.lastRest?new Date(state.lastRest):null;
      el('last-rest').textContent=rest&&!Number.isNaN(rest.valueOf())?'Último descanso · '+rest.toLocaleString('es-AR'):'Último descanso sin registrar';
      el('s-level').textContent=state.level;
      el('s-hp').textContent=`PG ${c.hpCurrent??'—'} / ${c.hpMax??'—'}`;
      el('s-known').textContent=state.formulae.length;
      el('s-known-max').textContent=`sin límite · ${freeFormulae()} gratis por nivel`;
      let left=0;for(let l=1;l<=6;l++)left+=remaining(l);
      el('s-extracts-left').textContent=left;
      el('s-grit').textContent=gritMax()-state.gritSpent;
      el('s-grit-max').textContent=`de ${gritMax()} máx.`;

      const levels=[1,2,3,4,5,6].filter(l=>totalExtracts(l)>0);
      el('slot-grid').innerHTML=levels.map(l=>{const total=totalExtracts(l),rem=remaining(l),prep=preparedAt(l),open=openSlots(l);return `<article class="slot"><div class="smalllabel">Nivel ${l} · DC ${extractDC(l)}</div><div class="metric">${rem}<em> / ${total}</em></div><div class="smalllabel">${prep} preparado(s) · ${open} libre(s)</div><div class="pips">${Array.from({length:total},(_,i)=>`<span class="pip ${i<prep?'prep':i<rem?'on':''}"></span>`).join('')}</div><div class="slot-actions"><button class="btn sm" data-restore="${l}" ${rem===total?'disabled':''}>＋</button><button class="btn sm primary" data-spend="${l}" title="Mezclar y usar un extracto en el momento" ${open===0?'disabled':''}>− usar libre</button></div></article>`}).join('') || '<p class="muted">Sin extractos todavía a este nivel.</p>';

      const groups=Object.values(state.prepared.reduce((g,p)=>{const k=p.level+'|'+p.name;(g[k]||=({...p,count:0})).count++;return g},{})).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
      el('prepared-list').innerHTML=groups.length?groups.map(p=>`<article class="entry"><div><h3>${esc(p.name)} <span class="level-badge">N${p.level}</span> <b style="color:var(--gold)">×${p.count}</b></h3><small>DC ${extractDC(p.level)}</small></div><div class="row"><button class="btn sm primary" data-drink="${esc(p.uid)}">Usar 1</button><button class="btn sm" data-more="${esc(p.uid)}" title="Preparar otro igual" ${openSlots(p.level)?'':'disabled'}>＋</button><button class="btn sm ghost" data-unprep="${esc(p.uid)}" title="Me equivoqué: liberar un espacio">−</button></div></article>`).join(''):'<div class="empty">Nada preparado. Tocá «Preparar extracto» para elegir de tus fórmulas.</div>';

      el('feature-list').innerHTML=FEATURES.filter(([l])=>l<=state.level).map(([l,name,text])=>`<article class="entry"><div><h3>${esc(name)} <span class="level-badge">N${l}</span></h3><small>${esc(text())}</small></div></article>`).join('');
      const next=FEATURES.find(([l])=>l>state.level);
      el('feature-next').textContent=next?`Próxima: ${next[1]} a nivel ${next[0]}. Las mejoras por nivel (inspiración, studied strike, resistencia a venenos, sentido de trampas) se actualizan solas.`:'';

      const rem=el('known-reminder');const missing=freeFormulae()-state.formulae.length;
      rem.classList.toggle('hidden',missing<=0);
      if(missing>0)rem.innerHTML=`<button class="btn sm" style="float:right" data-openadd>Agregar ahora</button>📜 Todavía podés elegir <b>${missing}</b> fórmula(s) gratis por tu nivel. Además podés copiar todas las que quieras de libros de alquimista o investigador, o del libro de un mago, si el conjuro está en la lista del alquimista (mismo costo que un mago).`;

      const q=filter.trim().toLowerCase();
      const items=state.formulae.filter(f=>(levelFilter==='all'||String(f.level)===levelFilter)&&(!q||[f.name,f.school,f.description].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
      const shown=[...new Set(state.formulae.map(f=>f.level))].sort((a,b)=>a-b);
      el('filters').innerHTML=['all',...shown].map(l=>`<button class="filter ${levelFilter===String(l)?'active':''}" data-filter="${l}">${l==='all'?'Todas':l===0?'Trucos':'Nivel '+l}</button>`).join('');
      el('formula-list').innerHTML=items.length?items.map(f=>`<article class="entry"><div><h3>${esc(f.name)} <span class="level-badge">${f.level===0?'Truco':'N'+f.level}</span></h3><small>${esc(f.school||'Sin escuela')}${f.source?' · '+esc(f.source):''}</small><div class="spell-summary" style="margin-top:6px;font-size:13px;color:#d6dbe5">${esc((f.description||'').slice(0,160))}${(f.description||'').length>160?'…':''}</div></div><div class="row"><button class="btn sm" data-formula="${esc(f.id)}">Detalles</button><button class="btn sm primary" data-use="${esc(f.id)}" ${canUse(f)?'':'disabled'}>Usar</button></div></article>`).join(''):'<div class="empty">No hay fórmulas en esta vista. Probá otro filtro o agregá una nueva.</div>';

      el('insp-left').textContent=inspirationMax()-state.inspirationSpent;
      el('insp-max').textContent=inspirationMax();
      root.querySelectorAll('.insp-die').forEach(n=>n.textContent=inspirationDie().split(' ')[0]);
      el('insp-combat-cost').textContent=combatInspirationCost();
      el('insp-info').innerHTML=`Dado: <b>${esc(inspirationDie())}</b>. Sin gastar usos: ${esc(freeInspiration().join('; '))}.`+
        (hasTalent('Combat Inspiration')?' Combat Inspiration: ataque o salvación cuesta 1 uso.':'')+
        (hasTalent('Inspired Alertness')?' Inspired Alertness: 1 uso para no quedar desprevenido.':'')+
        (hasTalent('Numerical Alchemy')?` ${hasTalent('Numerical Alchemy, Greater')?'Numerical Alchemy mayor':'Numerical Alchemy'}: 1 uso para mezclar un extracto en ${hasTalent('Numerical Alchemy, Greater')?'una acción estándar':'1 asalto'}.`:'');
      el('grit-left-2').textContent=gritMax()-state.gritSpent;
      el('grit-max-2').textContent=gritMax();
      el('grit-max-label').textContent=extraGrit()?`Máximo (mod. Sab + ${2*extraGrit()} Extra Grit)`:'Máximo (mod. Sab, mín. 1)';
      el('talent-count').textContent=state.level<3?'Los talentos empiezan en nivel 3.':`${usedTalentSlots()} de ${talentSlots()} elegidos (uno cada 2 niveles desde el 3${state.talentedDeeds.length?`; ${state.talentedDeeds.length} usado(s) en deeds por Talented Shot`:''}).`;
      const talentText=d=>`${d.es?`<small>${esc(d.es)}</small>`:''}${d.text?`<details style="margin-top:4px"><summary class="muted" style="font-size:12px;cursor:pointer">Texto completo (API${d.source?' · '+esc(d.source):''})</summary><div style="font-size:12.5px;margin-top:4px">${esc(d.text)}</div></details>`:d.source?`<small> · ${esc(d.source)}</small>`:''}`;
      el('talent-list').innerHTML=state.talents.map((t,i)=>{const d=talentInfo(t.name)??{name:t.name};return `<article class="entry"><div><h3>${esc(t.name)}${d.studied?' <span class="level-badge">*</span>':''}</h3>${talentText(d)}</div><button class="btn sm bad" data-talent-remove="${i}">Quitar</button></article>`}).join('')||'<div class="empty">Sin talentos elegidos.</div>';
      el('api-feats').innerHTML=state.level<2?'':['Amateur Gunslinger','Gunsmithing'].map(n=>{const a=state.apiFeats[n];return `<article class="entry"><div><h3>${esc(n)} <span class="level-badge">Packing Heat</span></h3><small>${a?'API: '+esc(a.benefit)+(a.source?' · '+esc(a.source):''):'⚠ Sin datos de la API todavía (texto fijo): '+esc(FEAT_FALLBACK[n])}</small></div>${a?.url?`<a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">Fuente ↗</a>`:''}</article>`}).join('');
      el('deed1').innerHTML='<option value="">— Sin elegir —</option>'+level1Deeds().map(s=>`<option value="${esc(s)}" ${state.deed===s?'selected':''}>${esc(deedInfo(s)?.name??s)}</option>`).join('');
      // Talented Shot (11º): un deed de pistolero de nivel (nivel de investigador − 4) o menor en lugar de un talento.
      const talentedMax=state.level-4, taken=new Set([state.deed,...state.talentedDeeds]);
      el('talented-shot-field').hidden=!(state.level>=11&&apiDeeds);
      el('deed-talented').innerHTML='<option value="">— Agregar deed —</option>'+(apiDeeds??[]).filter(d=>d.min_level<=talentedMax&&!taken.has(d.slug)).sort((a,b)=>a.min_level-b.min_level||a.name.localeCompare(b.name)).map(d=>`<option value="${esc(d.slug)}">N${d.min_level} · ${esc(d.name)}</option>`).join('');
      const deedCard=(slug,badge,removable)=>{const d=deedInfo(slug);if(!d)return '';
        return `<article class="entry"><div><h3>${esc(d.name)} <span class="level-badge">${esc(badge)}</span></h3>${d.cost||d.es?`<small>${d.cost?`<b>${esc(d.cost)}</b> · `:''}${esc(d.es)}</small>`:''}${d.text?`<details style="margin-top:4px"><summary class="muted" style="font-size:12px;cursor:pointer">Texto completo (API${d.source?' · '+esc(d.source):''})</summary><div style="font-size:12.5px;white-space:pre-line;margin-top:4px">${esc(d.text)}</div></details>`:''}</div><div class="row"><button class="btn sm primary" data-deed-use>Usar (−1 grit)</button>${removable?`<button class="btn sm bad" data-deed-remove="${esc(slug)}">Quitar</button>`:''}</div></article>`};
      el('deed-list').innerHTML=(state.deed?deedCard(state.deed,'Amateur Gunslinger',false):'')
        +state.talentedDeeds.map(s=>deedCard(s,'Talented Shot',true)).join('')
        +(state.level>=4?`<article class="entry"><div><h3>Blind Shot (Su) <span class="level-badge">Shot in the Dark</span></h3><small><b>1 grit</b> · Ignora la probabilidad de fallo por ocultación con armas de fuego hasta el final del turno (no te deja ver al objetivo).</small></div><button class="btn sm primary" data-deed-use>Usar (−1 grit)</button></article>`:'');
      setValue('deeds',state.deeds);
      setValue('studied-target',state.studiedTarget);
      el('studied-bonus-info').innerHTML=state.level<4
        ? 'Studied Combat se obtiene en nivel 4. Todavía no disponible.'
        : `<b>Studied Combat</b>: ${hasTalent('Quick Study')?'acción rápida (Quick Study)':'acción de movimiento'} para estudiar un objetivo visible. +${studiedBonus()} perspicacia ${hasTalent('Studied Defense')?'a la CA contra él (Studied Defense, en vez de al ataque)':'a ataques cuerpo a cuerpo'} y como daño de precisión contra él, dura ${hasTalent('Prolonged Study')?Math.max(2,2*intMod())+' asalto(s) (Prolonged Study)':Math.max(1,intMod())+' asalto(s)'} o hasta usar Studied Strike. No se puede re-estudiar al mismo objetivo en 24h sin gastar 1 inspiración.<br/><b>Studied Strike</b> (acción gratuita en un golpe exitoso cuerpo a cuerpo contra el objetivo estudiado): +${studiedStrikeDice()}d6 de daño de precisión. No se multiplica en crítico.${(()=>{const t=state.talents.map(x=>talentInfo(x.name)).filter(d=>d?.studied);return t.length?'<br/><b>Talentos de golpe estudiado (*, uno por ataque)</b>: '+t.map(d=>esc(d.name)+' — '+esc(d.es||d.text)).join('<br/>'):''})()}`;
    }

    el('slot-grid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.spend&&openSlots(+b.dataset.spend)>0)setSpent(+b.dataset.spend,1);if(b.dataset.restore)setSpent(+b.dataset.restore,-1)});
    el('rest').addEventListener('click',()=>{if(!confirm('¿Descanso diario? Recupera los espacios de extractos (los preparados sin usar se pierden) e inspiración; el grit vuelve al valor de inicio del día (1, +2 por Extra Grit).'))return;state.spent={1:0,2:0,3:0,4:0,5:0,6:0};state.prepared=[];state.inspirationSpent=0;state.gritSpent=Math.max(0,gritMax()-(1+2*extraGrit()));state.lastRest=new Date().toISOString();save('Descanso completado')});
    el('prepared-list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const uid=b.dataset.drink||b.dataset.unprep||b.dataset.more;const p=state.prepared.find(x=>x.uid===uid);if(!p)return;if(b.dataset.more){prepare(p,1);return}state.prepared=state.prepared.filter(x=>x.uid!==uid);if(b.dataset.drink){state.spent={...state.spent,[p.level]:(state.spent[p.level]||0)+1};save(`Usaste ${p.name}`);return}save()});
    function prepare(f,qty){const n=Math.min(qty,openSlots(f.level));if(n<1){toast('Sin espacio libre de ese nivel');return false}for(let i=0;i<n;i++)state.prepared.push({uid:f.id+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:f.name,level:f.level});save(n<qty?`Solo había espacio para ${n}: ${f.name} ×${n}`:`${f.name} ×${n} preparado`);return true}
    el('prepare').onclick=()=>{
      const options=state.formulae.filter(f=>f.level>=1&&openSlots(f.level)>0).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
      investigatorModal(`<button data-close class="btn sm close" aria-label="Cerrar">✕</button><div class="eyebrow">ALQUIMIA</div><h2>Preparar extracto</h2><p class="muted">Elegí cuántas copias querés de cada una. Solo aparecen niveles con espacio libre.</p><div id="prep-options">${options.length?options.map(f=>`<div class="entry" style="margin-bottom:8px"><div><h3 style="font-size:14px">${esc(f.name)} <span class="level-badge">N${f.level}</span></h3><small>${openSlots(f.level)} libre(s) de nivel ${f.level}</small></div><div class="row"><input type="number" aria-label="Cantidad" data-qty="${esc(f.id)}" min="1" max="${openSlots(f.level)}" value="1" style="width:56px"/><button class="btn sm primary" data-prep="${esc(f.id)}">＋ Preparar</button></div></div>`).join(''):'<div class="empty">No hay espacios libres o no tenés fórmulas de nivel 1+.</div>'}</div>`);
      el('prep-options').addEventListener('click',e=>{const b=e.target.closest('[data-prep]');if(!b)return;const f=state.formulae.find(x=>x.id===b.dataset.prep);if(!f)return;const qty=Math.max(1,parseInt(el('prep-options').querySelector(`[data-qty="${CSS.escape(f.id)}"]`).value,10)||1);closeModal();prepare(f,qty)});
    };
    el('formula-search').addEventListener('input',e=>{filter=e.target.value;render()});
    // Usar una fórmula: los trucos no gastan; si no, se toma una copia preparada y, si no hay, se mezcla en un espacio libre.
    const canUse=f=>f.level===0||state.prepared.some(p=>p.level===f.level&&p.name===f.name)||openSlots(f.level)>0;
    function useFormula(f){
      if(f.level===0){toast('Truco: no consume extractos');return}
      const p=state.prepared.find(x=>x.level===f.level&&x.name===f.name);
      if(p){state.prepared=state.prepared.filter(x=>x!==p);state.spent={...state.spent,[f.level]:(state.spent[f.level]||0)+1};save(`Usaste ${f.name} preparado · nivel ${f.level}`);return}
      if(openSlots(f.level)<1){toast('No quedan extractos de nivel '+f.level);return}
      state.spent={...state.spent,[f.level]:(state.spent[f.level]||0)+1};save(`Mezclaste y usaste ${f.name} · nivel ${f.level} −1 extracto`);
    }
    const spellFields=s=>({cast:s.casting_time??'',components:s.components??'',range:s.range??'',duration:s.duration??'',save:s.saving_throw??'',sr:s.spell_resistance??''});
    async function formulaDetail(id){
      const f=state.formulae.find(x=>x.id===id);if(!f)return;
      const cell=(label,v)=>`<div class="detail-cell"><b>${label}</b>${esc(v||'Consultar reglas')}</div>`;
      investigatorModal(`<button data-close class="btn sm close" aria-label="Cerrar">✕</button><div class="eyebrow">${f.level===0?'TRUCO':'FÓRMULA DE NIVEL '+f.level}</div><h2>${esc(f.name)}</h2><p class="muted">${esc(f.school||'Sin escuela especificada')}</p>
        <div class="detail-grid">${cell('Lanzamiento',f.cast)}${cell('Componentes',f.components)}${cell('Alcance',f.range)}${cell('Duración',f.duration)}${cell('Salvación',f.save)}<div class="detail-cell"><b>CD de salvación</b>${extractDC(f.level,f.school)}</div></div>
        <h3>Cómo funciona</h3><div class="rule-text">${esc(strip(f.description)||'Sin descripción.')}</div>
        <p class="muted" style="font-size:12px">Preparados: ${state.prepared.filter(p=>p.name===f.name).length} · Libres de nivel ${f.level}: ${f.level?openSlots(f.level):'—'}</p>
        <div class="detail-foot">${/^https?:/.test(f.source??'')?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(f.source)}">Ver fuente ↗</a>`:''}<button class="btn bad" id="remove-formula">Quitar</button><button class="btn primary" id="use-detail" ${canUse(f)?'':'disabled'}>${f.level===0?'Usar truco':'Usar · nivel '+f.level}</button></div>`);
      el('remove-formula').onclick=()=>{if(!confirm('¿Quitar '+f.name+' de tus fórmulas?'))return;state.formulae=state.formulae.filter(x=>x.id!==f.id);closeModal();save()};
      el('use-detail').onclick=()=>{useFormula(f);formulaDetail(f.id)};
      // Fórmulas agregadas antes de guardar los detalles: se completan una vez desde la API.
      if(!f.cast&&f.source!=='manual'){try{const {data}=await apiGet('/api/spells',{q:f.name,class:'investigator',limit:5});const s=data.find(x=>x.name.toLowerCase()===f.name.toLowerCase());
        if(s){Object.assign(f,spellFields(s));save();if(el('remove-formula'))formulaDetail(f.id)}}catch(_){}}
    }
    el('formula-list').addEventListener('click',e=>{const d=e.target.closest('[data-formula]'),u=e.target.closest('[data-use]');
      if(d)formulaDetail(d.dataset.formula);if(u){const f=state.formulae.find(x=>x.id===u.dataset.use);if(f)useFormula(f)}});
    el('filters').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;levelFilter=b.dataset.filter;render()});
    el('known-reminder').addEventListener('click',e=>{if(e.target.closest('[data-openadd]'))el('search-api').click()});

    el('insp-spend-1').onclick=()=>{if(inspirationMax()-state.inspirationSpent<1){toast('Sin inspiración');return}state.inspirationSpent++;save(`Gastaste 1 inspiración (+${inspirationDie()})`)};
    el('insp-spend-2').onclick=()=>{const cost=combatInspirationCost();if(inspirationMax()-state.inspirationSpent<cost){toast('Sin inspiración suficiente');return}state.inspirationSpent+=cost;save(`Gastaste ${cost} inspiración (+${inspirationDie()} a ataque/salvación)`)};
    el('insp-restore').onclick=()=>{state.inspirationSpent=0;save()};
    el('grit-spend').onclick=()=>{if(gritMax()-state.gritSpent<1){toast('Sin grit');return}state.gritSpent++;save()};
    el('deed1').onchange=e=>{state.deed=e.target.value;save()};
    el('deed-talented').onchange=e=>{const s=e.target.value;if(!s)return;state.talentedDeeds.push(s);save(usedTalentSlots()>talentSlots()?'Deed agregado (ojo: superás los talentos de tu nivel)':'Deed agregado')};
    el('deed-list').addEventListener('click',e=>{const rm=e.target.closest('[data-deed-remove]');if(rm){state.talentedDeeds=state.talentedDeeds.filter(s=>s!==rm.dataset.deedRemove);save();return}
      if(!e.target.closest('[data-deed-use]'))return;if(gritMax()-state.gritSpent<1){toast('Sin grit');return}state.gritSpent++;save('Gastaste 1 grit')});
    el('talent-list').addEventListener('click',e=>{const b=e.target.closest('[data-talent-remove]');if(!b)return;state.talents.splice(+b.dataset.talentRemove,1);state.gritSpent=Math.min(state.gritSpent,gritMax());save()});
    el('add-talent').onclick=()=>{
      const owned=new Set(state.talents.map(t=>t.name));
      const list=allTalents(),names=new Set(list.map(t=>t.name));
      const why=t=>owned.has(t.name)&&!REPEATABLE.has(t.name)?'Ya lo tenés':t.level>state.level?`Nivel ${t.level}`:t.prereq&&names.has(t.prereq)&&!owned.has(t.prereq)?`Requiere ${t.prereq}`:'';
      const draw=q=>el('talent-options').innerHTML=list.filter(t=>!q||[t.name,t.es,t.text].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name)).map(t=>{const w=why(t);return `<div class="entry" style="margin-bottom:8px"><div><h3 style="font-size:14px">${esc(t.name)}${t.studied?' <span class="level-badge">*</span>':''} <span class="level-badge">N${t.level}</span></h3><small>${esc(t.es||t.text)}${t.prereq?' · Requisito: '+esc(t.prereq):''}${t.source?' · '+esc(t.source):''}${t.text&&t.es?' · API en inglés en «Texto completo» al elegirlo':''}</small></div><button class="btn sm primary" data-pick-talent="${esc(t.name)}" ${w?'disabled title="'+esc(w)+'"':''}>${w?esc(w):'＋ Elegir'}</button></div>`}).join('');
      investigatorModal(`<button data-close class="btn sm close" aria-label="Cerrar">✕</button><div class="eyebrow">INVESTIGATOR</div><h2>Elegir talento</h2><p class="muted">${apiTalents?'Desde la API.':'⚠ Lista fija (sin conexión con la API).'} ${usedTalentSlots()} de ${talentSlots()} elegidos. * = talento de studied combat (solo uno se aplica por ataque). Los requisitos que no son talentos los tenés que revisar vos.</p><input id="talent-q" class="search" type="search" placeholder="Filtrar…" style="width:100%;margin-bottom:10px"/><div id="talent-options"></div><p><a href="https://aonprd.com/InvestigatorTalents.aspx" target="_blank" rel="noopener noreferrer">Lista completa en Archives of Nethys ↗</a></p>`);
      draw('');
      el('talent-q').oninput=e=>draw(e.target.value.trim().toLowerCase());
      el('talent-options').addEventListener('click',e=>{const b=e.target.closest('[data-pick-talent]');if(!b)return;state.talents.push({name:b.dataset.pickTalent});closeModal();save(usedTalentSlots()>talentSlots()?'Talento agregado (ojo: superás los de tu nivel)':'Talento agregado')});
    };
    el('grit-gain').onclick=()=>{state.gritSpent=Math.max(0,state.gritSpent-1);save()};
    el('deeds').addEventListener('change',e=>{state.deeds=e.target.value;save()});
    el('studied-target').addEventListener('change',e=>{state.studiedTarget=e.target.value;save()});

    el('add-manual').onclick=()=>{
      investigatorModal(`<button data-close class="btn sm close" aria-label="Cerrar">✕</button><div class="eyebrow">MANUAL</div><h2>Agregar fórmula</h2><form id="manual-form">
        <div class="two"><div class="field"><label for="m-name">Nombre</label><input required id="m-name"/></div><div class="field"><label for="m-level">Nivel</label><select id="m-level">${[0,1,2,3,4,5,6].map(l=>`<option value="${l}">${l}</option>`).join('')}</select></div></div>
        <div class="field"><label for="m-school">Escuela</label><input id="m-school"/></div>
        <div class="field"><label for="m-desc">Descripción</label><textarea id="m-desc" rows="4"></textarea></div>
        <button class="btn primary" type="submit">Agregar</button></form>`);
      el('manual-form').onsubmit=e=>{e.preventDefault();const name=el('m-name').value.trim();if(!name)return;state.formulae.push({id:name.toLowerCase().replace(/[^a-z0-9]/g,'')+'-'+Date.now().toString(36),name,level:Number(el('m-level').value),school:el('m-school').value,description:el('m-desc').value,source:'manual'});closeModal();save('Fórmula agregada')};
    };

    el('search-api').onclick=()=>{
      investigatorModal(`<button data-close class="btn sm close" aria-label="Cerrar">✕</button><div class="eyebrow">API PATHFINDER 1E</div><h2>Buscar fórmulas</h2>
        <p class="muted" style="font-size:12.5px">Pega directo a <code>${API_BASE}</code>, filtrado por <code>class=investigator</code>. Los nombres y descripciones están en inglés.</p>
        <div class="two"><div class="field"><label for="api-level">Nivel (opcional)</label><select id="api-level"><option value="">Cualquiera</option>${[0,1,2,3,4,5,6].map(l=>`<option value="${l}">${l}</option>`).join('')}</select></div>
        <div class="field"><label for="api-q">Buscar texto (en inglés)</label><input id="api-q" placeholder="acid, poison, disguise…"/></div></div>
        <button class="btn primary sm" id="api-go" type="button">Buscar</button>
        <div id="api-results" style="margin-top:14px"></div>`);
      el('api-go').onclick=async()=>{
        const level=el('api-level').value, q=el('api-q').value.trim();
        el('api-results').innerHTML='<p class="muted">Consultando…</p>';
        try{
          const json=await apiGet('/api/spells',{class:'investigator',limit:20,level,q});
          if(!json.data.length){el('api-results').innerHTML='<p class="muted">Sin resultados.</p>';return}
          el('api-results').innerHTML=json.data.map(s=>`<div class="entry" style="margin-bottom:8px"><div><h3 style="font-size:14px">${esc(s.name)} <span class="level-badge">inv. N${s.classes.investigator}</span></h3><small>${esc(s.school||'')}</small></div><button class="btn sm primary" data-pick="${esc(s.id)}">＋ Agregar</button></div>`).join('');
          el('api-results').querySelectorAll('[data-pick]').forEach(btn=>{
            btn.onclick=()=>{
              const s=json.data.find(x=>String(x.id)===btn.dataset.pick);
              if(state.formulae.some(f=>f.name.toLowerCase()===s.name.toLowerCase())){toast('Ya la tenés agregada');return}
              state.formulae.push({id:s.slug,name:s.name,level:s.classes.investigator,school:s.school,description:s.description,source:s.source_url,...spellFields(s)});
              save('Agregada: '+s.name);
            };
          });
        }catch(err){el('api-results').innerHTML=`<p class="muted">Error: ${esc(err.message)}</p>`}
      };
    };

    // Objetos del catálogo: las armas de fuego son a distancia y los bonificadores confiables de la API se cargan
    // como efecto del objeto (solo 'foundry-structured', ver docs/api-bonificadores-dudosos.md).
    const BONUS_TARGETS={ac:'ac',allSavingThrows:'saves',fort:'fortitude',ref:'reflex',will:'will',init:'initiative',cmb:'cmb',cmd:'cmd',attack:'attack',damage:'damage',str:'ability:strength',dex:'ability:dexterity',con:'ability:constitution',int:'ability:intelligence',wis:'ability:wisdom',cha:'ability:cha'};
    const BONUS_TYPES={enh:'enhancement',resist:'resistance'};
    function itemEffect(record,item){
      const modifiers=(Array.isArray(record.bonuses)?record.bonuses:[]).flatMap(b=>{
        if(b.source!=='foundry-structured'||!/^[+-]?\d+$/.test(String(b.formula??'').trim()))return [];
        const value=Number(b.formula);
        if(b.target==='nac')return [{target:'ac',type:b.type==='enh'?'naturalEnhancement':'naturalArmor',value}];
        const target=BONUS_TARGETS[b.target],type=BONUS_TYPES[b.type]??b.type;
        return target&&CombatRules.types[type]?[{target,type,value}]:[];
      });
      return modifiers.length?{name:item.name,sourceKind:'item',source:item.name,equipmentId:item.id,active:true,modifiers,notes:'Creado automáticamente desde la API; solo cuenta mientras el objeto está equipado.',url:item.url}:null;
    }
    const baseItemRecord=PathfinderApi.itemRecord;
    PathfinderApi.itemRecord=(record,...rest)=>{
      const item=baseItemRecord(record,...rest);
      if(!visible())return item;
      if(String(record.base_stats?.proficiency??'').toLowerCase()==='firearm')item.mode='ranged'; // la API marca las pistolas como "One-Handed"
      pendingEffect=itemEffect(record,item);
      return item;
    };
    // Después de cada guardado: agrega el efecto del objeto recién traído y borra los efectos automáticos de
    // objetos que ya no están en el inventario (los efectos cargados a mano no se tocan).
    function syncItemEffects(){
      let changed=false;
      if(pendingEffect&&(c.inventory??[]).some(i=>i.id===pendingEffect.equipmentId)){c.effects=[...(c.effects??[]),pendingEffect];changed=true}
      pendingEffect=null;
      const ids=new Set((c.inventory??[]).map(i=>i.id));
      const kept=(c.effects??[]).filter(e=>!(e.equipmentId&&!ids.has(e.equipmentId)&&String(e.notes??'').startsWith('Creado automáticamente')));
      if(kept.length!==(c.effects??[]).length){c.effects=kept;changed=true}
      if(changed)save('Bonificadores del objeto actualizados; equipalo para que cuenten.');
    }

    // La hoja suelta anterior (steel-hound.html, guardada en este navegador) se puede pasar una vez a este personaje.
    const LEGACY_KEY = 'steel-hound:save:v1', LEGACY_DONE = 'steel-hound:save:v1:moved';
    function legacySave(){try{return localStorage.getItem(LEGACY_DONE)?null:JSON.parse(localStorage.getItem(LEGACY_KEY))}catch(_){return null}}
    function renderLegacy(){
      const old=legacySave(), box=el('legacy-import');
      box.classList.toggle('hidden',!old?.formulae);
      if(old?.formulae)box.innerHTML=`Este navegador tiene tu hoja suelta anterior (<b>${esc(old.name)}</b>, nivel ${esc(old.level)}, ${old.formulae.length} fórmula(s), ${(old.talents??[]).length} talento(s)). <div class="row" style="margin-top:8px"><button class="btn sm primary" data-legacy="move">Pasarla a ${esc(c.name)}</button><button class="btn sm ghost" data-legacy="dismiss">No, gracias</button></div>`;
    }
    el('legacy-import').addEventListener('click',e=>{
      const b=e.target.closest('[data-legacy]');if(!b)return;
      if(b.dataset.legacy==='dismiss'){localStorage.setItem(LEGACY_DONE,'dismissed');renderLegacy();return}
      const old=legacySave();if(!old||!confirm(`¿Reemplazar los datos de ${c.name} por los de la hoja anterior (nivel, atributos, fórmulas, talentos, equipo…)?`))return;
      const before=JSON.parse(JSON.stringify(c));
      const {sheet:oldSheet={},name:_n,level,int,wis,spent,lastRest,schema:_s,...inv}=old;
      const {id:_id,name:_name,...sheetFields}=oldSheet;
      Object.assign(c,sheetFields,{level,intelligence:int,wisdom:wis,spent:{...spent},lastRest:lastRest??null,investigator:inv});
      // Una ficha inválida dejaría la campaña ilegible para toda la mesa: se valida antes de guardar.
      try{SaveState.parseBackup(JSON.stringify({schema:2,activeCharacter:null,characters:[c]}))}
      catch(err){for(const k of Object.keys(c))delete c[k];Object.assign(c,before);toast('No se pudo pasar: '+err.message);return}
      localStorage.setItem(LEGACY_DONE,new Date().toISOString());
      save('Hoja anterior pasada a '+c.name);
    });

    let loaded = false;
    function show(character){
      bind(character);
      render();
      renderLegacy();
      syncItemEffects();
      loadApiFeats();
      if(!loaded){loaded=true;loadApiTalents();loadApiDeeds()}
    }

    return { handles, show };
  }

  return { handles, create };
})();
