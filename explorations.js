(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const data = globalThis.PARKING_DATA.degrees;
  const math = globalThis.ParkingMath;
  const format = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const tuple = values => '(' + values.join(', ') + ')';

  function ordinaryTerm(parts, symbol) {
    const multiplicities = new Map();
    for (const part of parts) multiplicities.set(part, (multiplicities.get(part) || 0) + 1);
    return [...multiplicities].map(([part, count]) =>
      symbol + '<sub>' + part + '</sub>' + (count > 1 ? '<sup>' + count + '</sup>' : '')
    ).join('');
  }

  function representativeCycles(parts) {
    let start = 1;
    return parts.map(size => {
      const cycle = Array.from({length: size}, () => start++);
      return '(' + cycle.join(' ') + ')';
    }).join(' ');
  }

  function renderOrdinary(n) {
    const rows = data[n].ordinary;
    $('ordinary-heading').innerHTML = 'Calculate PF<sub>' + n + '</sub>';
    $('fixed-rows').innerHTML = rows.map(row =>
      '<tr><th scope="row">' + tuple(row.partition) + '</th><td>' + representativeCycles(row.partition)
      + '</td><td>' + format(row.fixed) + '</td><td>' + format(row.z) + '</td><td>'
      + format(row.power) + '</td></tr>'
    ).join('');
    $('orbit-rows').innerHTML = rows.map(row => {
      const example = row.partition.flatMap((size, i) => Array(size).fill(i + 1));
      return '<tr><th scope="row">' + tuple(row.partition) + '</th><td>' + tuple(example)
        + '</td><td>' + format(row.homogeneous) + '</td></tr>';
    }).join('');
    const example = n < 2 ? rows[0] : rows.find(row =>
      row.partition[0] === 2 && row.partition.length === n - 1);
    $('fixed-example').textContent = n === 1
      ? 'At n = 1 the identity fixes the only list, (1).'
      : 'For (1 2), cars 1 and 2 must choose the same preference. There are '
        + format(example.fixed) + ' fixed parking lists.'
        + (n === 2 ? ' The only one is (1, 1).' : '')
        + (n === 3 ? ' They are (1, 1, 1), (1, 1, 2), (1, 1, 3), and (2, 2, 1).' : '');
    for (const [id, field, symbol] of [
      ['ordinary-power', 'power', 'p'], ['ordinary-h', 'homogeneous', 'h']
    ]) {
      $(id).innerHTML = 'PF<sub>' + n + '</sub> = ' + rows.map(row =>
        (row[field] === '1' ? '' : format(row[field]) + ' ') + ordinaryTerm(row.partition, symbol)
      ).join(' + ');
    }
  }

  const examples = {
    degree3: {
      preferences: [1, 2, 3], signs: [1, 1, -1], initial: 1,
      matchings: [[], [[1, 3]], [[1, 2]], [[2, 3]]],
      breakdown: 'For shape (1, 1, 1) at n = 3, the only sorted list is (1, 2, 3). There are 8 ways to assign signs with no arc. With one arc there are 3 choices of endpoints, 2 opposite-sign choices and 2 choices for the unmatched sign. Thus c = 8 + 12 = '
    },
    degree5: {
      preferences: [1, 1, 1, 3, 4], signs: [-1, -1, 1, 1, -1], initial: 1,
      matchings: [[], [[3, 4]], [[1, 3]], [[1, 4]]],
      breakdown: 'For shape (3, 1, 1) at n = 5, ten sorted lists give 80 triples with no arc. Across those lists there are 15 possible one-arc choices, each with 4 compatible assignments of sign products. Thus c = 80 + 60 = '
    },
    nested: {
      preferences: [1, 2, 3, 4], signs: [1, 1, -1, -1], initial: 1,
      matchings: [[], [[1, 4], [2, 3]], [[1, 3], [2, 4]], [[1, 2], [3, 4]]],
      breakdown: 'For shape (1, 1, 1, 1) at n = 4, there are 16 triples with no arc and 48 with one arc. Two disjoint arcs give 4 sign patterns. Two nested arcs give 2 because the opening signs must agree. Thus c = 16 + 48 + 4 + 2 = '
    }
  };
  const rules = {
    parking: 'The preferences form a parking function',
    odd: 'Each used preference has odd multiplicity',
    matching: 'Arcs are disjoint at their endpoints and do not cross',
    opposite: 'Each arc joins opposite sign products',
    gapFree: 'Every value under an arc appears in the list',
    nested: 'Nested arcs have the same sign product at their left endpoints'
  };
  let example = examples.degree3;
  let signs = [];

  const sign = x => x === -1 ? '−' : x === 1 ? '+' : '0';
  const arcLabel = arcs => arcs.length ? arcs.map(tuple).join(', ') : 'No arcs';

  function drawTriple(n, products, arcs, checks) {
    const x = value => 38 + (value - 1) * (284 / (n - 1));
    const base = 88;
    const title = 'Sign products ' + tuple(Array.from({length: n}, (_, i) => sign(products.get(i + 1))))
      + '. Matching: ' + arcLabel(arcs) + '.';
    const edges = arcs.map(([left, right]) => {
      const start = x(left), end = x(right);
      const height = Math.min(84, 22 + (end - start) * 0.25);
      const allowed = checks.matching && checks.opposite && checks.gapFree && checks.nested;
      return '<path class="triple-arc' + (allowed ? '' : ' triple-arc-invalid') + '" d="M '
        + start + ' ' + (base - 15) + ' Q ' + (start + end) / 2 + ' ' + (base - height) + ' '
        + end + ' ' + (base - 15) + '"/>';
    }).join('');
    const nodes = Array.from({length: n}, (_, i) => {
      const value = i + 1, pos = x(value), product = products.get(value);
      const kind = product === -1 ? 'negative' : product === 1 ? 'positive' : 'unused';
      return '<g class="triple-node triple-' + kind + '"><circle cx="' + pos + '" cy="' + base
        + '" r="15"/><text x="' + pos + '" y="' + (base + 5) + '">' + sign(product)
        + '</text><text class="triple-slot" x="' + pos + '" y="121">' + value + '</text></g>';
    }).join('');
    $('triple-svg').innerHTML = '<title id="triple-svg-title">' + title + '</title>' + edges + nodes;
  }

  function renderTriple() {
    const {preferences} = example;
    const n = preferences.length;
    const arcs = example.matchings[Number($('triple-matching').value)];
    const {counts, products, checks} = math.oddTripleChecks(preferences, signs, arcs);
    const shape = [...counts.values()].sort((a, b) => b - a);
    const {coefficient} = data[n].odd.find(row => String(row.partition) === String(shape));
    $('triple-degree').textContent = 'n = ' + n + ' · λ = ' + tuple(shape);
    [...$('triple-signs').children].forEach((button, i) => {
      button.querySelector('span').textContent = sign(signs[i]);
      button.setAttribute('aria-pressed', String(signs[i] < 0));
    });
    drawTriple(n, products, arcs, checks);
    const aggregate = Array.from({length: n}, (_, i) => sign(products.get(i + 1)));
    $('triple-summary').textContent = 'b = ' + tuple(preferences) + ' · σ̄ = ' + tuple(aggregate)
      + ' · τ = ' + (arcs.length ? '{' + arcLabel(arcs) + '}' : '∅');
    $('triple-checks').innerHTML = Object.entries(rules).map(([rule, label]) =>
      '<li class="' + (checks[rule] ? 'triple-pass' : 'triple-fail') + '"><strong>'
      + (checks[rule] ? 'Pass' : 'Fail') + '</strong> ' + label + '</li>'
    ).join('');
    $('triple-status').textContent = Object.values(checks).every(Boolean)
      ? 'Valid triple. It contributes one to c for shape ' + tuple(shape) + '.'
      : 'This triple fails the marked conditions.';
    $('triple-count').textContent = example.breakdown + format(coefficient) + '.';
  }

  function loadExample() {
    example = examples[$('triple-example').value];
    signs = [...example.signs];
    $('triple-matching').replaceChildren(...example.matchings.map((arcs, i) =>
      new Option(arcLabel(arcs), i)));
    $('triple-matching').value = example.initial;
    $('triple-signs').replaceChildren(...example.preferences.map((preference, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Negative sign for car ' + (i + 1) + ', preference ' + preference);
      button.innerHTML = preference + '<span></span>';
      button.addEventListener('click', () => {
        signs[i] *= -1;
        renderTriple();
      });
      return button;
    }));
    renderTriple();
  }

  $('triple-example').addEventListener('change', loadExample);
  $('triple-matching').addEventListener('change', renderTriple);
  loadExample();
  globalThis.ParkingExplorations = {renderOrdinary};
})();
