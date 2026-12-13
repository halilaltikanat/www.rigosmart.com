/* Renders Rigo's own FX faceplates into .ra-rack[data-units] blocks. */
(function () {
  if (!window.RigoAnalog) return;
  var racks = document.querySelectorAll('.ra-rack[data-units]');
  for (var i = 0; i < racks.length; i++) {
    var names = racks[i].getAttribute('data-units').split('|');
    for (var j = 0; j < names.length; j++) {
      var d = RigoAnalog.demoData(names[j]);
      if (!d) continue;
      d.simulateMeters = false;
      var box = document.createElement('div');
      racks[i].appendChild(box);
      RigoAnalog.render(box, j + 1, d, function () {});
    }
  }
  /* Size scaled product shots to their content (CSS transform does not affect layout). */
  function fit() {
    var shots = document.querySelectorAll('.shot.scaled');
    for (var k = 0; k < shots.length; k++) {
      var sh = shots[k], rack = sh.querySelector('.ra-rack');
      var sc = parseFloat(getComputedStyle(sh).getPropertyValue('--s')) || 1;
      var pad = parseFloat(getComputedStyle(sh).paddingTop) * 2;
      sh.style.height = Math.ceil(rack.offsetHeight * sc + pad) + 'px';
    }
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
})();
