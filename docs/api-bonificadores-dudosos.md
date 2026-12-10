# Bonificadores de objetos en la API PF1e: qué se aplica solo y qué es dudoso

Relevamiento del 2026-12-09 sobre el catálogo completo de `https://api-pathfinder1e.vercel.app/api/items` (5392 objetos, bajados página por página). **Actualización del mismo día:** a las 15:03 UTC la API sumó armas, armaduras y escudos comunes (Longsword, Rapier, Pistol, Pepperbox, Chain shirt…) y llegó a 5859 objetos. Los números de este informe son de antes de esa carga.

## Resumen

| Dato | Cantidad |
|---|---|
| Objetos en el catálogo | 5392 (magic 2879, gear 1168, weapon 677, armor 423, container 178, equipment 47, consumable 20) |
| Objetos con algún bonificador | 876 |
| Bonificadores en total | 1222 |
| Origen `foundry-structured` | 163 (13 %) |
| Origen `aonprd-heuristic` | 1059 (87 %) |
| Objetos que la app ahora carga con efecto automático | 67 |

Ningún objeto mezcla los dos orígenes: cada uno tiene solo bonificadores estructurados o solo heurísticos.

## Qué hace la app ahora

En la hoja del Steel Hound (`steel-hound.html`, sin tocar los archivos compartidos de `src/`), `itemEffect` convierte en efecto **solo** los bonificadores que cumplen todo esto:

1. `source === 'foundry-structured'`.
2. `formula` es un número entero (`"2"`, `"+1"`).
3. `target` es uno de: `ac`, `nac` (armadura natural), `allSavingThrows`, `fort`, `ref`, `will`, `init`, `cmb`, `cmd`, `attack`, `damage`, `str`, `dex`, `con`, `int`, `wis`, `cha`.
4. `type` existe en `CombatRules.types`, después de traducir `enh` → `enhancement` y `resist` → `resistance`.

El efecto queda atado al objeto (`equipmentId`), así que solo cuenta mientras está **equipado**. Todo lo demás sigue como nota en el objeto, igual que antes.

Lo probé con Ring of Protection +1, Cloak of Resistance +2, Amulet of Natural Armor +1 y Headband of Vast Intelligence +2. CA, toque, salvaciones e Int dieron lo esperado. Los 67 efectos generados pasan `CombatData.validate`.

## Por qué el resto es dudoso

### 1. Los heurísticos salen de leer el texto en inglés, y el texto casi siempre tiene condiciones

`aonprd-heuristic` toma una frase de la descripción (campo `raw`) y le adivina tipo, valor y objetivo. El valor y el tipo suelen estar bien. El problema es que la frase dice **cuándo** aplica, y eso se pierde.

- 351 de los 1059 tienen palabras de condición ("against", "when", "while", "if", "made to", "once per"…).
- Ejemplos:
  - **Agile Alpenstock**: `target: "cmd"`, `raw: "+2 enhancement bonus to CMD against trip attempts"`. Si se aplicara, sumaría +2 a la DMC siempre, no solo contra derribo.
  - **Adhesive**: `target: "cmb"`, `raw: "...combat maneuver checks made to disarm, grapple... when the wearer is using a natural weapon or unarmed strike"`.
  - **Altar of Cayden Cailean**: `target: "allSavingThrows"`, `raw: "+2 resistance bonus on saving throws against fear and poison"`.

La app no tiene bonificadores condicionales: un efecto está activo o no. Aplicarlos siempre inflaría los números en silencio.

**Cómo se podría trabajar:** agregar en la API un campo `condition` (texto o enum: `vs_trip`, `vs_fear`, `vs_poison`…) y en la app mostrar esos efectos desactivados, con la condición a la vista, para prenderlos a mano en el momento.

### 2. 350 heurísticos no tienen objetivo (`target: null`)

La frase no se pudo asignar a ningún número de la ficha. Ejemplos:

- **Akhentepi's Armor**: `"+3 insight bonus on that initiative check"`. Es iniciativa, pero de una tirada puntual.
- **Aldori Dueling Armor**: `"+2 enhancement bonus on initiative checks"`. Este sí debería ser `init`, y el heurístico no lo detectó.
- **All-Seeing Eye**: bonificador a la CD de conjuros de adivinación y a pruebas de disipar.
- **Altar of Abadar**: `"+2 competence bonus on Diplomacy, Perception, Profession, and Sense Motive checks"`. Son varias habilidades en una sola frase.

**Cómo se podría trabajar:** permitir `target` como lista, y revisar a mano los casos simples como el de iniciativa.

### 3. Objetos genéricos sin valor

Las entradas "madre" no traen bonificador, o traen el máximo de la serie:

| Objeto | Bonificadores |
|---|---|
| Ring of Protection | ninguno (las variantes +1…+5 sí) |
| Belt of Giant Strength, Headband of Vast Intelligence, Belt of Incredible Dexterity, Amulet of Natural Armor | ninguno (las variantes +2/+4/+6 o +1…+5 sí) |
| Cloak of Resistance | heurístico `+5`, `target: null`: tomó el máximo del texto ("+1 a +5") |

Si alguien agrega el genérico en vez de la variante, no obtiene nada, o con el heurístico obtendría +5.

**Cómo se podría trabajar:** en la API, ocultar o marcar los genéricos (`variant_parent: true`) y que el buscador muestre primero las variantes.

### 4. Objetos importantes sin ningún bonificador

- **Bracers of Armor** (+1 a +8): 0 bonificadores en las 9 entradas. Es uno de los objetos más comunes para subir la CA.
- Las **Ioun Stones** (61 entradas) existen, pero sin revisar una por una no sé cuáles traen datos.

**Cómo se podría trabajar:** completar en la API los objetos más usados: bracers, ioun stones, armaduras y armas +N.

### 5. Bonificadores estructurados que la app descarta a propósito

Son 96 de los 163 estructurados:

- **Habilidades (34):** usan claves en inglés (`skill.stealth`, `skill.craft.alchemy`, `skill.disableDevice`), pero en la ficha las habilidades se escriben a mano y en cualquier idioma ("Sigilo"), así que no hay con qué emparejarlas de forma segura. Hace falta un diccionario de habilidades (clave de la API → nombre en la ficha) o que la ficha guarde una clave canónica por habilidad.
- **`aac` (3):** mejora al bonificador de armadura. Se sumaría encima de la armadura equipada y daría doble conteo, porque las reglas de apilamiento de mejoras sobre armadura no están modeladas.
- **`nattack` / `ndamage` (5 + 5):** ataques naturales; la app no los modela.
- **Otros sin equivalente en la ficha:** `spellResist` (3), `cl` (1), `carryStr` (1), `chaChecks`/`dexChecks`/`dexSkills` (6), `wisPen`/`chaPen`/`intPen` (3).
- **Fórmulas no numéricas:** **Iron Mask, common** trae `min(0, -floor(@abilities.dex.mod / 2))` para CA, DMC y pruebas de Destreza. Es sintaxis de Foundry VTT; habría que evaluarla.

### 6. Tipos abreviados o con otro nombre

Los estructurados usan `enh` y `resist`, y los heurísticos `enhancement`, `resistance` y `natural armor` (con espacio). La app traduce `enh` y `resist`; cualquier otro tipo que no reconozca se descarta. Convendría que la API normalice los tipos a una sola lista.

## Otros problemas del catálogo encontrados de paso

1. **~~No hay armas ni armaduras comunes.~~ Resuelto el 2026-12-09 a las 15:03 UTC.** Antes de esa carga: No existen "Longsword", "Rapier", "Sap", "Dagger", "Pistol", "Musket", "Chain Shirt", "Leather Armor", "Studded Leather" ni "Heavy Steel Shield" como objeto propio. Solo hay versiones con nombre propio o mágicas (por ejemplo, "Adamantine Dagger" o "Enervating Pistol"), cuyo `base_stats.matched_name` apunta al arma base. Para un personaje que empieza con equipo común, el buscador no sirve: hay que cargarlo a mano.
2. **Propiedades de armadura cargadas como armadura.** Entradas como "Adhesive", "Advancing" o "Adamant" tienen `type: "armor"` y la app las trata como una armadura. Si alguien la equipa, **desequipa la armadura real** (`CombatData.putItem` deja una sola armadura equipada). Habría que marcarlas como `subtype: "armor_ability"` o filtrarlas.
3. **Armas de fuego como cuerpo a cuerpo (corregido).** La API trae `category: "One-Handed"` para las pistolas, y la app solo miraba `category` para decidir si un arma es a distancia. La hoja del Steel Hound lo corrige por su cuenta usando `proficiency === "firearm"`; la app del bardo sigue igual. Falta modelar que, dentro del primer incremento de alcance, un arma de fuego ataca contra la **CA de toque**.
4. **Nombres repetidos:** 65 nombres aparecen más de una vez. Puede que sean variantes legítimas, pero el buscador no las distingue.
5. **Armas y armaduras sin estadísticas:** 264 de 677 armas y 174 de 423 armaduras vienen sin `base_stats`, así que no cargan daño ni CA.

## Prioridades sugeridas

1. ~~Agregar al catálogo armas, armaduras y escudos comunes.~~ Ya está hecho; falta revisar que las nuevas entradas traigan `base_stats` completos.
2. Separar las propiedades de armadura (punto 2 de la sección anterior) para que no reemplacen la armadura equipada.
3. Completar Bracers of Armor y otros objetos muy usados (sección 4).
4. Campo `condition` y efectos desactivados por defecto en la app (sección 1).
5. Diccionario de habilidades para aplicar los 34 bonificadores estructurados a habilidades (sección 5).
