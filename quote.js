(() => {
  'use strict';

  /* ======================================================
     Quote of the day
     A different happy quote each day, picked from the date,
     in English or French. Like the Advent calendar, the date
     can be faked for testing:
       index.html?today=2026-12-24
     ====================================================== */

  const DICKENS = { en: 'Charles Dickens, A Christmas Carol', fr: 'Charles Dickens, Un chant de Noël' };

  // { en, fr, author }. No author means no name is shown.
  const QUOTES = [
    { en: 'The best gifts don’t fit under a tree: time, laughter and the people you love.',
      fr: 'Les plus beaux cadeaux ne tiennent pas sous le sapin : du temps, des rires et les gens qu’on aime.' },
    { en: 'Christmas is proof that a little light can change the whole night.',
      fr: 'Noël, c’est la preuve qu’une petite lumière peut changer toute la nuit.' },
    { en: 'Happiness grows when you share it, like warm cookies on a cold day.',
      fr: 'Le bonheur grandit quand on le partage, comme des biscuits chauds un jour de froid.' },
    { en: 'Be the reason someone smiles today.',
      fr: 'Sois la raison du sourire de quelqu’un aujourd’hui.' },
    { en: 'Life is like a snowflake: every single day is one of a kind.',
      fr: 'La vie est comme un flocon de neige : chaque jour est unique.' },
    { en: 'Slow down. Drink the hot chocolate. Look at the lights. This is the good part.',
      fr: 'Ralentis. Bois ton chocolat chaud. Regarde les lumières. C’est ça, le meilleur moment.' },
    { en: 'The magic of Christmas isn’t in the presents, it’s in being present.',
      fr: 'La magie de Noël n’est pas dans les cadeaux, mais dans le fait d’être là, ensemble.' },
    { en: 'A kind word is a gift that never needs wrapping.',
      fr: 'Un mot gentil est un cadeau qui n’a jamais besoin d’emballage.' },
    { en: 'Every day is a little gift. Some just come with better wrapping.',
      fr: 'Chaque jour est un petit cadeau. Certains ont juste un plus joli papier.' },
    { en: 'Home is wherever your favourite people gather around the table.',
      fr: 'La maison, c’est là où tes personnes préférées se retrouvent autour de la table.' },
    { en: 'Let your heart be light, your cocoa warm and your worries small.',
      fr: 'Que ton cœur soit léger, ton chocolat chaud et tes soucis tout petits.' },
    { en: 'The brightest decorations are the smiles of the people around you.',
      fr: 'Les plus belles décorations sont les sourires des gens qui t’entourent.' },
    { en: 'Joy isn’t something you find. It’s something you make, and then share.',
      fr: 'La joie ne se trouve pas : elle se fabrique, puis elle se partage.' },
    { en: 'Snow falls quietly, yet it changes everything. So can kindness.',
      fr: 'La neige tombe en silence, et pourtant elle change tout. La gentillesse aussi.' },
    { en: 'Collect moments, not things. And maybe a few cookies.',
      fr: 'Collectionne les moments, pas les objets. Et peut-être quelques biscuits.' },
    { en: 'The darkest days of the year can also be the brightest.',
      fr: 'Les jours les plus sombres de l’année peuvent aussi être les plus lumineux.' },
    { en: 'Life is short: eat the gingerbread, sing out of tune, laugh too loud.',
      fr: 'La vie est courte : mange le pain d’épices, chante faux, ris trop fort.' },
    { en: 'Small acts of kindness are the lights that keep the world glowing.',
      fr: 'Les petits gestes de gentillesse sont les lumières qui font briller le monde.' },
    { en: 'A cosy evening with friends is worth more than anything on a wish list.',
      fr: 'Une soirée douillette entre amis vaut plus que tout ce qu’il y a sur une liste de souhaits.' },
    { en: 'Wishes are like stars: the more you look up, the more you see.',
      fr: 'Les vœux sont comme les étoiles : plus on lève les yeux, plus on en voit.' },
    { en: 'There’s no wrong way to build a snowman, or to be happy.',
      fr: 'Il n’y a pas de mauvaise façon de faire un bonhomme de neige, ni d’être heureux.' },
    { en: 'Keep a little Christmas in your heart, and every day will sparkle.',
      fr: 'Garde un peu de Noël dans ton cœur, et chaque jour brillera.' },
    { en: 'Be gentle with yourself. You are a gift too.',
      fr: 'Sois doux avec toi-même. Toi aussi, tu es un cadeau.' },
    { en: 'Laughter is the best ornament any home can have.',
      fr: 'Le rire est la plus belle décoration d’une maison.' },
    { en: 'Life is better with twinkly lights and good company.',
      fr: 'La vie est plus belle avec des lumières qui scintillent et de bons amis.' },
    { en: 'Today is a blank page. Fill it with something that makes you smile.',
      fr: 'Aujourd’hui est une page blanche. Remplis-la avec quelque chose qui te fait sourire.' },
    { en: 'The world feels softer under the snow, and a little kinder in December.',
      fr: 'Le monde semble plus doux sous la neige, et un peu plus gentil en décembre.' },
    { en: 'I will honour Christmas in my heart, and try to keep it all the year.',
      fr: 'J’honorerai Noël dans mon cœur, et j’essaierai d’en garder l’esprit toute l’année.',
      author: DICKENS },
    { en: 'There is nothing in the world so irresistibly contagious as laughter and good-humour.',
      fr: 'Rien au monde n’est aussi irrésistiblement contagieux que le rire et la bonne humeur.',
      author: DICKENS },
  ];

  // Special days, by "month-day"
  const SPECIAL = {
    '12-24': { en: 'Tonight the whole world waits for the magic together. Enjoy every twinkle.',
               fr: 'Ce soir, le monde entier attend la magie ensemble. Profite de chaque scintillement.' },
    '12-25': { en: 'Merry Christmas! May your day be merry, bright and full of love.',
               fr: 'Joyeux Noël ! Que ta journée soit joyeuse, lumineuse et pleine d’amour.' },
    '12-31': { en: 'Every ending is also a beginning. Here’s to a bright new year!',
               fr: 'Chaque fin est aussi un début. Vive une nouvelle année pleine de lumière !' },
    '1-1':   { en: 'Happy New Year! 365 new pages, and the pen is in your hand.',
               fr: 'Bonne année ! 365 nouvelles pages, et c’est toi qui tiens le stylo.' },
  };

  // French spacing (non-breaking space before ! ? : ;)
  const frenchSpaces = (str) => str.replace(/ ([!?:;»])/g, ' $1');

  function getToday() {
    const fake = new URLSearchParams(location.search).get('today');
    if (fake && /^\d{4}-\d{2}-\d{2}$/.test(fake)) {
      const [y, m, d] = fake.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date();
  }

  let shown = '';

  function showQuote() {
    const today = getToday();
    const lang = window.I18N.lang;
    const stamp = `${today.toDateString()}|${lang}`;
    if (stamp === shown) return; // same day and language: nothing to do
    shown = stamp;

    const month = today.getMonth() + 1;
    const day = today.getDate();

    // day of the year (0–365): moves one step through the list every day
    const dayOfYear = Math.floor(
      (Date.UTC(today.getFullYear(), today.getMonth(), day) - Date.UTC(today.getFullYear(), 0, 1)) / 86400000
    );

    const quote = SPECIAL[`${month}-${day}`] || QUOTES[dayOfYear % QUOTES.length];
    const text = lang === 'fr' ? frenchSpaces(quote.fr) : quote.en;
    const author = quote.author ? quote.author[lang] : '';

    document.getElementById('quote-date').textContent = window.I18N.dayMonth(today);
    document.getElementById('quote-text').textContent = text;

    const authorEl = document.getElementById('quote-author');
    authorEl.textContent = author ? `— ${author}` : '';
    authorEl.hidden = !author;
  }

  showQuote();

  // a new quote appears by itself after midnight (checked every minute,
  // and when you come back to the tab), and on a language change
  setInterval(showQuote, 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) showQuote();
  });
  window.addEventListener('focus', showQuote);
  window.I18N.onChange(showQuote);
})();
