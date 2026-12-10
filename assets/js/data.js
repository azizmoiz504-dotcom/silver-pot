/* Silver Pot — product catalogue
 * Source: silverpot.org product listing (December 2026).
 * Duplicate listings on the live site were merged (e.g. two "30CM X 75 SQ.FT" entries become one
 * product with two photos). Dimensions / capacities are not published on the live site, so they
 * are shown as "on request" until Silver Pot supplies them.
 */
(function () {
  const IMG = 'assets/img/products/';

  const families = {
    containers: {
      label: 'Containers',
      singular: 'Aluminium Container',
      index: '01',
      blurb: 'Rectangular aluminium containers with matching lids, from single portions to family trays.',
    },
    platters: {
      label: 'Platters',
      singular: 'Aluminium Platter',
      index: '02',
      blurb: 'Oval embossed platters for mandi, ouzi, grills and every celebration in between.',
    },
    foil: {
      label: 'Foil',
      singular: 'Aluminium Foil',
      index: '03',
      blurb: 'Household boxes to 300-metre catering rolls, in 30 cm and 45 cm widths.',
    },
  };

  const containerCopy =
    'A rectangular aluminium container supplied with a matching lid. The rolled rim seats the lid and keeps food in; the walls take oven heat and freezer cold, then go straight to recycling.';
  const platterCopy =
    'An oval aluminium serving platter with an embossed base and fluted rim, made for grills, rice dishes and catering spreads, then for the recycling bin.';

  const P = [
    // ---- Containers (order as on silverpot.org) ----
    { id: '8325', family: 'containers', name: 'Container with Lid', code: '8325', imgs: ['IMG_5054-1'], tags: ['Lid included'] },
    { id: '8342', family: 'containers', name: 'Container with Lid', code: '8342', imgs: ['IMG_5059-1'], tags: ['Lid included'] },
    { id: '8367', family: 'containers', name: 'Container with Lid', code: '8367', imgs: ['IMG_5064-1'], tags: ['Lid included'] },
    { id: '8576-3', family: 'containers', name: '3-Compartment Container', code: '8576', variant: '3 Compartment', imgs: ['IMG_5100-2'], tags: ['Lid included', '3 compartments'] },
    { id: '8576-2', family: 'containers', name: '2-Compartment Container', code: '8576', variant: '2 Compartment', imgs: ['IMG_5107-1'], tags: ['Lid included', '2 compartments'] },
    { id: '8389', family: 'containers', name: 'Container with Lid', code: '8389', imgs: ['IMG_5068-1'], tags: ['Lid included'] },
    { id: '83120', family: 'containers', name: 'Container with Lid', code: '83120', imgs: ['IMG_5073-1'], tags: ['Lid included'] },
    { id: '83120E', family: 'containers', name: 'Container with Lid', code: '83120E', variant: '1120', imgs: ['IMG_5080-1'], tags: ['Lid included'] },
    { id: '83185', family: 'containers', name: 'Container with Lid', code: '83185', imgs: ['IMG_5085-1'], tags: ['Lid included'] },
    { id: '73365', family: 'containers', name: 'Container with Lid', code: '73365', imgs: ['IMG_5091-2'], tags: ['Lid included'] },
    { id: '83166', family: 'containers', name: 'Broast Container', code: '83166', variant: 'Broast', imgs: ['IMG_5119-1'], tags: ['Lid included', 'Broast'] },
    { id: '8357', family: 'containers', name: 'Container with Lid', code: '8357', imgs: ['IMG_5096-2'], tags: ['Lid included'] },
    { id: '83241', family: 'containers', name: 'Container with Lid', code: '83241', imgs: ['IMG_5113-1'], tags: ['Lid included'] },

    // ---- Platters ----
    { id: '6550', family: 'platters', name: 'Oval Platter', code: '6550', imgs: ['IMG_5127-1'], tags: ['Embossed base'] },
    { id: '6586', family: 'platters', name: 'Oval Platter', code: '6586', imgs: ['IMG_5133-1'], tags: ['Embossed base'] },
    { id: '65180', family: 'platters', name: 'Oval Platter', code: '65180', imgs: ['IMG_5138-1'], tags: ['Embossed base'] },
    { id: '65220', family: 'platters', name: 'Oval Platter', code: '65220', imgs: ['IMG_5144-1'], tags: ['Embossed base'] },

    // ---- Foil ----
    { id: 'F30-25', family: 'foil', name: 'Aluminium Foil', code: '30 × 25', width: '30 cm', length: '25 sq.ft', imgs: ['IMG_5283-2'], tags: ['Household'] },
    { id: 'F30-75', family: 'foil', name: 'Aluminium Foil', code: '30 × 75', width: '30 cm', length: '75 sq.ft', imgs: ['IMG_5275-1', 'IMG_5280-1'], tags: ['Household', 'Boxed'] },
    { id: 'F30-200', family: 'foil', name: 'Aluminium Foil', code: '30 × 200', width: '30 cm', length: '200 sq.ft', imgs: ['IMG_5171'], tags: ['Kitchen'] },
    { id: 'F30-150', family: 'foil', name: 'Catering Foil Roll', code: '30 × 150/300', width: '30 cm', length: '150 m / 300 m', imgs: ['IMG_5164'], tags: ['Catering'] },
    { id: 'F45-13', family: 'foil', name: 'Aluminium Foil', code: '45 × 13.5', width: '45 cm', length: '13.5 sq.ft', imgs: ['IMG_5176-1'], tags: ['Household'] },
    { id: 'F45-37', family: 'foil', name: 'Aluminium Foil', code: '45 × 37.5', width: '45 cm', length: '37.5 sq.ft', imgs: ['IMG_5149-1'], tags: ['Household'] },
    { id: 'F45-150', family: 'foil', name: 'Catering Foil Roll', code: '45 × 150/300', width: '45 cm', length: '150 m / 300 m', imgs: [], tags: ['Catering'] },
    { id: 'PROMO-CF', family: 'foil', name: 'Promo Pack: Foil + Cling Film', code: 'PROMO · C/F', width: '45 cm foil · 30 cm film', length: '37.5 sq.ft + 100 sq.ft', imgs: ['IMG_5236'], tags: ['Promo pack', 'Cling film'] },
    { id: 'PROMO-3', family: 'foil', name: 'Promo Pack: Foil 1 × 3', code: 'PROMO · 1×3', width: '45 cm', length: '37.5 sq.ft × 3', imgs: ['IMG_5285-1'], tags: ['Promo pack', 'Value'] },
  ];

  P.forEach((p) => {
    p.familyLabel = families[p.family].singular;
    p.images = p.imgs.map((n) => IMG + n + '.webp');
    p.image = p.images[0] || 'assets/img/foil-roll.svg';
    p.placeholder = p.images.length === 0;
    p.title =
      p.family === 'foil'
        ? `${p.name} ${p.width} × ${p.length}`
        : `${p.name} · ${p.code}${p.variant && /\d{3,}/.test(p.variant) ? ' (' + p.variant + ')' : ''}`;
    p.description =
      p.family === 'containers'
        ? containerCopy + (p.tags.includes('3 compartments') ? ' Three compartments keep mains and sides apart.' : p.tags.includes('2 compartments') ? ' Two compartments keep mains and sides apart.' : '')
        : p.family === 'platters'
        ? platterCopy
        : p.tags.includes('Catering')
        ? `A heavy catering roll for professional kitchens: ${p.width} wide in ${p.length} lengths, for covering, wrapping, baking and storing in volume.`
        : p.tags.includes('Promo pack')
        ? `A value promo pack (${p.length}) for retail shelves and pantry stock-ups.`
        : `Kitchen aluminium foil, ${p.width} × ${p.length}, for cooking, freezing, wrapping and storing.`;
    p.specs =
      p.family === 'foil'
        ? [['Width', p.width], ['Length', p.length], ['Material', 'Aluminium'], ['Packing', 'On request']]
        : [['Model', p.code + (p.variant ? ' · ' + p.variant : '')], ['Material', 'Aluminium'], ['Dimensions', 'On request'], ['Carton qty', 'On request']];
  });

  window.SP = { families, products: P, byId: Object.fromEntries(P.map((p) => [p.id, p])) };
})();
