(function () {
  'use strict';
  var GLAZES = {
    cobalt:    { name: 'Cobalt',     color: '#1b3c9e', left: 7,  text: 'Deep Iznik blue. Thins out at the rim and pools darker toward the foot.' },
    turquoise: { name: 'Turquoise',  color: '#1aa39c', left: 4,  text: 'Tile turquoise. Leans green where it runs thick, blue where it breaks thin.' },
    coral:     { name: 'Coral',      color: '#d9452f', left: 3,  text: 'A warm red. Softens to cream along the edges.' },
    night:     { name: 'Night',      color: '#1f2440', left: 9,  text: 'Matte, almost-black navy with small blue speckles inside.' },
    milk:      { name: 'Milk White', color: '#f6f4ee', left: 12, text: 'Satin white. The speckles of the clay show faintly through it.' },
    sun:       { name: 'Sun',        color: '#f3b52a', left: 2,  text: 'Glossy mustard yellow. It runs in the kiln and darkens toward the rim.' }
  };
  var root = document.documentElement;
  var oldCoat = document.getElementById('old-coat');
  var newCoat = document.getElementById('new-coat');
  var newPaint = document.getElementById('new-paint');
  var current = 'cobalt';

  function pour(key) {
    var g = GLAZES[key];
    // The previous glaze stays underneath until the new one covers it
    oldCoat.setAttribute('fill', GLAZES[current].color);
    newPaint.setAttribute('fill', g.color);
    newCoat.classList.add('is-up');
    newCoat.getBoundingClientRect(); // commit the start position
    newCoat.classList.remove('is-up');
    root.style.setProperty('--glaze', g.color);

    document.getElementById('name').textContent = 'Speckled mug, ' + g.name.toLowerCase();
    document.getElementById('text').textContent = g.text;
    document.getElementById('left').textContent = g.left + ' left from this firing';
    document.getElementById('mug-cap').textContent = g.name + ' glaze, fired at 1,240 °C';
    current = key;
  }

  document.querySelector('.swatches').addEventListener('change', function (e) {
    if (e.target.name === 'glaze' && e.target.value !== current) pour(e.target.value);
  });
})();