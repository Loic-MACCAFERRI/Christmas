/* ==========================================================
   Translations (English / French)

   - Static page text uses HTML attributes:
       data-i18n="key"          -> text content
       data-i18n-aria="key"     -> aria-label
       data-i18n-title="key"    -> title (tooltip)
   - Scripts use I18N.t('key', { variables }).
   - A value can be a function, for plurals and dates.
   - In French, spaces before ! ? : ; » and after « become
     non-breaking automatically (French typography).
   ========================================================== */
(() => {
  'use strict';

  // "1ᵉʳ décembre", "2 décembre"...
  const frDay = (d) => (Number(d) === 1 ? '1ᵉʳ' : String(d));
  const s = (n) => (n > 1 ? 's' : '');

  const STRINGS = {
    en: {
      // page
      'page.title': 'Christmas Tree',
      'intro.title': 'Merry Christmas',
      'tree.aria': 'Decorated Christmas tree',
      'lang.aria': 'Language',
      close: 'Close',

      // quote of the day
      'quote.label': 'Quote of the day',
      'date.dayMonth': ({ day, month }) => `${day} ${month}`,

      // settings panel
      'panel.aria': 'Tree settings',
      'panel.title': 'Christmas Tree',
      'panel.subtitle': 'Decorate it your way',
      ornaments: 'Ornaments',
      lights: 'Lights',
      snow: 'Snow',
      'snow.amount': 'Snow amount',
      'snow.light': 'Light',
      'snow.medium': 'Medium',
      'snow.heavy': 'Heavy',
      'snow.blizzard': 'Blizzard',
      'palette.label': 'Color palette',
      'palette.red-gold': 'Red & Gold',
      'palette.green-white': 'Green & White',
      'palette.blue-silver': 'Blue & Silver',
      'palette.pink-purple': 'Pink & Purple',
      'palette.copper-cream': 'Copper & Cream',
      'palette.rainbow': 'Rainbow',
      'palette.frosted': 'Frosted White',
      'palette.midnight': 'Midnight Gold',
      'palette.create': 'Create your own',
      'palette.edit': 'Edit',
      'palette.editAria': 'Edit {name}',
      shuffle: 'Shuffle ornaments',

      // palette editor
      'editor.back': 'Back to settings',
      'editor.new': 'New palette',
      'editor.edit': 'Edit palette',
      'editor.live': 'Changes show live on the tree',
      'editor.name': 'Name',
      'editor.tree': 'Tree',
      'editor.branch': 'Branch colour',
      'editor.placeholder': 'My palette {n}',
      'editor.colorBall': 'Ornament colour {n}',
      'editor.colorLight': 'Light colour {n}',
      'editor.removeBall': 'Remove ornament colour {n}',
      'editor.removeLight': 'Remove light colour {n}',
      'editor.addBall': 'Add ornament colour',
      'editor.addLight': 'Add light colour',
      'editor.save': 'Save palette',
      'editor.cancel': 'Cancel',
      'editor.delete': 'Delete palette',
      'editor.confirmDelete': 'Delete the palette "{name}"?',

      // Advent calendar
      'advent.open': 'Open the Advent calendar',
      'advent.short': 'Advent calendar',
      'advent.title': 'Advent Calendar',
      'advent.back': 'Back to the calendar',
      'advent.reset': '↺ Reset calendar',
      'advent.resetConfirm': 'Close all doors? Click again',
      'advent.resetDone': 'All doors are closed again. Your best scores are kept. Open them again!',
      'advent.statusBefore': 'Advent begins on December 1. All doors are locked until then.',
      'advent.statusAfter': ({ opened }) => `Christmas is here! You opened ${opened} of 24 doors.`,
      'advent.statusDuring': ({ unlocked, opened }) => `${unlocked} of 24 doors unlocked · ${opened} opened`,
      'door.aria': ({ day, state }) => `December ${day}, ${state}`,
      'door.opened': 'opened',
      'door.ready': 'ready to open',
      'door.locked': 'locked',
      'card.dayLevel': ({ day, level }) => `December ${day} · Level ${level}`,
      'card.best': ' · 🏆 Best {best}',
      'card.play': '▶ Play',
      'locked.notStarted': ({ day }) => `Not yet! Advent hasn’t started. Door ${day} opens on December ${day}.`,
      'locked.wait': ({ day, wait }) => `Not yet! Door ${day} opens on December ${day}, in ${wait} day${s(wait)}.`,
      'hint.waiting': 'Door {day} is waiting for you. Find it and open it!',
      'hint.done': 'You’ve opened today’s door. Open any earlier door to play its game again!',
      'hint.over': 'Advent is over. Merry Christmas! You can still play every game.',
      'hint.before': 'Come back on December 1 to open the first door.',
      'note.1': 'Welcome to Advent! Every door hides a little game.',
      'note.9': 'The games are back, and they’re harder now!',
      'note.17': 'Level 3 starts today. Good luck!',
      'note.24': 'Merry Christmas Eve! The final challenge.',

      // games: names, descriptions, help
      'game.catch.name': 'Gift Catcher',
      'game.catch.blurb': 'Gifts are falling from the sky. Catch them in Santa’s sack!',
      'game.catch.help': 'Move with ← → or drag. ⭐ is worth 3. Don’t drop a gift and avoid the coal!',
      'game.memory.name': 'Memory Match',
      'game.memory.blurb': 'Flip the cards and find every matching Christmas pair.',
      'game.memory.help': 'Click or tap two cards to flip them. Fewer misses and a faster time give more points.',
      'game.flappy.name': 'Flappy Sleigh',
      'game.flappy.blurb': 'Fly Santa’s sleigh between the chimneys and icicles.',
      'game.flappy.help': 'Press Space or ↑, or click/tap, to fly up.',
      'game.snake.name': 'Reindeer Train',
      'game.snake.blurb': 'Lead the reindeer to the carrots. Every carrot adds a reindeer to the train!',
      'game.snake.help': 'Steer with the arrow keys / WASD, or swipe. Don’t hit the fence, the snowmen or your own train.',
      'game.runner.name': 'Elf Run',
      'game.runner.blurb': 'The elf is late for work! Jump over everything in the way.',
      'game.runner.help': 'Press Space or ↑, or click/tap, to jump. Hold it for a higher jump.',
      'game.breakout.name': 'Ornament Smash',
      'game.breakout.blurb': 'Bounce a snowball off a candy cane to smash all the ornaments.',
      'game.breakout.help': 'Move with the mouse, your finger or ← →. Click, tap or Space throws the snowball.',
      'game.whack.name': 'Snowman Splat',
      'game.whack.blurb': 'Splat the snowmen popping out of the snow. But don’t hit Santa!',
      'game.whack.help': 'Click or tap the snowmen, or use keys 1–9 like a number pad. You have 30 seconds.',
      'game.tetris.name': 'Gift Stack',
      'game.tetris.blurb': 'Stack the falling gifts and fill complete rows to clear them.',
      'game.tetris.help': '← → move · ↑ rotate · ↓ faster · Space drops instantly.',

      // touch buttons
      'ctrl.left': 'Left',
      'ctrl.right': 'Right',
      'ctrl.up': 'Up',
      'ctrl.down': 'Down',
      'ctrl.rotate': 'Rotate',
      'ctrl.faster': 'Drop faster',
      'ctrl.drop': 'Drop',

      // game screens
      'hud.score': 'Score',
      'hud.best': 'Best',
      'game.levelTitle': '{name} · Level {level}',
      'game.play': 'Play',
      'game.again': 'Play again',
      'game.pressSpace': 'or press Space',
      'game.win': '🎉 You did it!',
      'game.timeUp': '⏰ Time’s up!',
      'game.over': '💥 Game over',
      'game.newBest': '🏆 New best score!',
      'game.best': 'Best: {best}',

      // text inside the games
      'catch.coal': 'Ouch, a lump of coal!',
      'catch.dropped': 'A gift fell in the snow!',
      'memory.pairs': 'Pairs {found}/{total}',
      'memory.win': ({ secs, misses, bonus }) =>
        `All pairs found in ${secs} s, with ${misses} miss${misses === 1 ? '' : 'es'}. Time bonus +${bonus}`,
      'flappy.crash': 'Crash! Watch out for the chimneys.',
      'snake.fence': 'The reindeer ran into the fence!',
      'snake.crash': 'The reindeer train crashed!',
      'runner.bonk': 'Bonk! The elf tripped.',
      'breakout.throw': 'Click, tap or Space to throw',
      'breakout.win': 'Every ornament smashed! Bonus +{bonus}',
      'breakout.out': 'Out of snowballs!',
      'whack.notSanta': '−20 Not Santa!',
      'tetris.top': 'The gifts piled up to the top!',
      'tetris.four': 'GIFT-TASTIC!',
      'tetris.cleared': '{n} lines!',
      'tetris.next': 'NEXT',
      'tetris.lines': 'LINES',
      'tetris.speed': 'SPEED',
    },

    fr: {
      // page
      'page.title': 'Sapin de Noël',
      'intro.title': 'Joyeux Noël',
      'tree.aria': 'Sapin de Noël décoré',
      'lang.aria': 'Langue',
      close: 'Fermer',

      // quote of the day
      'quote.label': 'Citation du jour',
      'date.dayMonth': ({ day, month }) => `${frDay(day)} ${month}`,

      // settings panel
      'panel.aria': 'Réglages du sapin',
      'panel.title': 'Sapin de Noël',
      'panel.subtitle': 'Décore-le à ta façon',
      ornaments: 'Boules',
      lights: 'Lumières',
      snow: 'Neige',
      'snow.amount': 'Quantité de neige',
      'snow.light': 'Légère',
      'snow.medium': 'Moyenne',
      'snow.heavy': 'Forte',
      'snow.blizzard': 'Tempête',
      'palette.label': 'Palette de couleurs',
      'palette.red-gold': 'Rouge et or',
      'palette.green-white': 'Vert et blanc',
      'palette.blue-silver': 'Bleu et argent',
      'palette.pink-purple': 'Rose et violet',
      'palette.copper-cream': 'Cuivre et crème',
      'palette.rainbow': 'Arc-en-ciel',
      'palette.frosted': 'Blanc givré',
      'palette.midnight': 'Or de minuit',
      'palette.create': 'Créer la tienne',
      'palette.edit': 'Modifier',
      'palette.editAria': 'Modifier {name}',
      shuffle: 'Mélanger les boules',

      // palette editor
      'editor.back': 'Retour aux réglages',
      'editor.new': 'Nouvelle palette',
      'editor.edit': 'Modifier la palette',
      'editor.live': 'Les changements s’affichent en direct sur le sapin',
      'editor.name': 'Nom',
      'editor.tree': 'Sapin',
      'editor.branch': 'Couleur des branches',
      'editor.placeholder': 'Ma palette {n}',
      'editor.colorBall': 'Couleur de boule {n}',
      'editor.colorLight': 'Couleur de lumière {n}',
      'editor.removeBall': 'Retirer la couleur de boule {n}',
      'editor.removeLight': 'Retirer la couleur de lumière {n}',
      'editor.addBall': 'Ajouter une couleur de boule',
      'editor.addLight': 'Ajouter une couleur de lumière',
      'editor.save': 'Enregistrer',
      'editor.cancel': 'Annuler',
      'editor.delete': 'Supprimer la palette',
      'editor.confirmDelete': 'Supprimer la palette « {name} » ?',

      // Advent calendar
      'advent.open': 'Ouvrir le calendrier de l’Avent',
      'advent.short': 'Calendrier de l’Avent',
      'advent.title': 'Calendrier de l’Avent',
      'advent.back': 'Retour au calendrier',
      'advent.reset': '↺ Réinitialiser',
      'advent.resetConfirm': 'Fermer toutes les portes ? Clique encore',
      'advent.resetDone': 'Toutes les portes sont refermées. Tes records sont conservés. À toi de les rouvrir !',
      'advent.statusBefore': 'L’Avent commence le 1ᵉʳ décembre. Toutes les portes restent fermées d’ici là.',
      'advent.statusAfter': ({ opened }) => `C’est Noël ! Tu as ouvert ${opened} porte${s(opened)} sur 24.`,
      'advent.statusDuring': ({ unlocked, opened }) =>
        `${unlocked} porte${s(unlocked)} sur 24 débloquée${s(unlocked)} · ${opened} ouverte${s(opened)}`,
      'door.aria': ({ day, state }) => `${frDay(day)} décembre, ${state}`,
      'door.opened': 'ouverte',
      'door.ready': 'prête à être ouverte',
      'door.locked': 'verrouillée',
      'card.dayLevel': ({ day, level }) => `${frDay(day)} décembre · Niveau ${level}`,
      'card.best': ' · 🏆 Record {best}',
      'card.play': '▶ Jouer',
      'locked.notStarted': ({ day }) =>
        `Pas encore ! L’Avent n’a pas commencé. La porte ${day} s’ouvre le ${frDay(day)} décembre.`,
      'locked.wait': ({ day, wait }) =>
        `Pas encore ! La porte ${day} s’ouvre le ${frDay(day)} décembre, dans ${wait} jour${s(wait)}.`,
      'hint.waiting': 'La porte {day} t’attend. Trouve-la et ouvre-la !',
      'hint.done': 'Tu as ouvert la porte du jour. Ouvre une porte précédente pour rejouer à son jeu !',
      'hint.over': 'L’Avent est terminé. Joyeux Noël ! Tu peux encore jouer à tous les jeux.',
      'hint.before': 'Reviens le 1ᵉʳ décembre pour ouvrir la première porte.',
      'note.1': 'Bienvenue dans l’Avent ! Chaque porte cache un petit jeu.',
      'note.9': 'Les jeux reviennent, et ils sont plus difficiles !',
      'note.17': 'Le niveau 3 commence aujourd’hui. Bonne chance !',
      'note.24': 'Joyeux réveillon ! Voici le défi final.',

      // games: names, descriptions, help
      'game.catch.name': 'Attrape-cadeaux',
      'game.catch.blurb': 'Des cadeaux tombent du ciel. Attrape-les dans la hotte du Père Noël !',
      'game.catch.help': 'Déplace-toi avec ← → ou en glissant. ⭐ vaut 3 points. Ne laisse tomber aucun cadeau et évite le charbon !',
      'game.memory.name': 'Memory de Noël',
      'game.memory.blurb': 'Retourne les cartes et trouve toutes les paires de Noël.',
      'game.memory.help': 'Clique ou touche deux cartes pour les retourner. Moins d’erreurs et un temps plus court rapportent plus de points.',
      'game.flappy.name': 'Traîneau volant',
      'game.flappy.blurb': 'Pilote le traîneau du Père Noël entre les cheminées et les stalactites de glace.',
      'game.flappy.help': 'Appuie sur Espace ou ↑, ou clique/touche l’écran, pour monter.',
      'game.snake.name': 'Le train des rennes',
      'game.snake.blurb': 'Guide les rennes jusqu’aux carottes. Chaque carotte ajoute un renne au train !',
      'game.snake.help': 'Dirige avec les flèches ou en glissant. Évite la clôture, les bonshommes de neige et ton propre train.',
      'game.runner.name': 'La course du lutin',
      'game.runner.blurb': 'Le lutin est en retard au travail ! Saute par-dessus tout ce qui bloque le chemin.',
      'game.runner.help': 'Appuie sur Espace ou ↑, ou clique/touche l’écran, pour sauter. Maintiens pour sauter plus haut.',
      'game.breakout.name': 'Casse-boules',
      'game.breakout.blurb': 'Fais rebondir une boule de neige sur un sucre d’orge pour casser toutes les boules.',
      'game.breakout.help': 'Bouge avec la souris, ton doigt ou ← →. Clique, touche l’écran ou appuie sur Espace pour lancer la boule de neige.',
      'game.whack.name': 'Tape-bonhomme',
      'game.whack.blurb': 'Écrase les bonshommes de neige qui sortent de la neige. Mais ne tape pas le Père Noël !',
      'game.whack.help': 'Clique ou touche les bonshommes de neige, ou utilise les touches 1–9 comme un pavé numérique. Tu as 30 secondes.',
      'game.tetris.name': 'Pile de cadeaux',
      'game.tetris.blurb': 'Empile les cadeaux qui tombent et remplis des lignes complètes pour les effacer.',
      'game.tetris.help': '← → déplacer · ↑ tourner · ↓ plus vite · Espace pour lâcher d’un coup.',

      // touch buttons
      'ctrl.left': 'Gauche',
      'ctrl.right': 'Droite',
      'ctrl.up': 'Haut',
      'ctrl.down': 'Bas',
      'ctrl.rotate': 'Tourner',
      'ctrl.faster': 'Descendre plus vite',
      'ctrl.drop': 'Lâcher',

      // game screens
      'hud.score': 'Score',
      'hud.best': 'Record',
      'game.levelTitle': '{name} · Niveau {level}',
      'game.play': 'Jouer',
      'game.again': 'Rejouer',
      'game.pressSpace': 'ou appuie sur Espace',
      'game.win': '🎉 Bravo !',
      'game.timeUp': '⏰ Temps écoulé !',
      'game.over': '💥 Partie terminée',
      'game.newBest': '🏆 Nouveau record !',
      'game.best': 'Record : {best}',

      // text inside the games
      'catch.coal': 'Aïe, un morceau de charbon !',
      'catch.dropped': 'Un cadeau est tombé dans la neige !',
      'memory.pairs': 'Paires {found}/{total}',
      'memory.win': ({ secs, misses, bonus }) =>
        `Toutes les paires trouvées en ${secs} s, avec ${misses} erreur${s(misses)}. Bonus de temps +${bonus}`,
      'flappy.crash': 'Boum ! Attention aux cheminées.',
      'snake.fence': 'Les rennes ont foncé dans la clôture !',
      'snake.crash': 'Le train des rennes s’est écrasé !',
      'runner.bonk': 'Boum ! Le lutin a trébuché.',
      'breakout.throw': 'Clic, toucher ou Espace pour lancer',
      'breakout.win': 'Toutes les boules sont cassées ! Bonus +{bonus}',
      'breakout.out': 'Plus de boules de neige !',
      'whack.notSanta': '−20 Pas le Père Noël !',
      'tetris.top': 'Les cadeaux ont atteint le sommet !',
      'tetris.four': 'CADEAU-TASTIQUE !',
      'tetris.cleared': '{n} lignes !',
      'tetris.next': 'SUIVANT',
      'tetris.lines': 'LIGNES',
      'tetris.speed': 'VITESSE',
    },
  };

  const LANGS = ['en', 'fr'];
  const STORAGE_KEY = 'christmas-tree-lang';

  // first visit: follow the browser's language; afterwards: remember the choice
  function initialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS.includes(saved)) return saved;
    } catch { /* ignore */ }
    return (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  }

  let lang = initialLang();
  const listeners = [];

  // French typography: non-breaking spaces before ! ? : ; » and after «
  const frenchSpaces = (str) => str.replace(/ ([!?:;»])/g, ' $1').replace(/« /g, '« ');

  function t(key, vars = {}) {
    let value = STRINGS[lang][key] ?? STRINGS.en[key];
    if (value === undefined) return key;
    value = typeof value === 'function'
      ? value(vars)
      : value.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return lang === 'fr' ? frenchSpaces(value) : value;
  }

  // "14 December" / "14 décembre" / "1ᵉʳ décembre"
  function dayMonth(date) {
    const month = date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long' });
    return t('date.dayMonth', { day: date.getDate(), month });
  }

  function applyStatic() {
    document.documentElement.lang = lang;
    document.title = t('page.title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    document.querySelectorAll('[data-i18n-title]').forEach((el) => el.setAttribute('title', t(el.dataset.i18nTitle)));
    document.querySelectorAll('[data-lang]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));
  }

  function setLang(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
    applyStatic();
    listeners.forEach((fn) => fn(lang));
  }

  // language buttons (EN / FR)
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });

  applyStatic();

  window.I18N = {
    t,
    dayMonth,
    setLang,
    get lang() { return lang; },
    onChange(fn) { listeners.push(fn); },
  };
})();
