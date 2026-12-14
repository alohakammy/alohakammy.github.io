(function () {
  var f = document.getElementById('donate');
  if (!f) return;
  var err = document.getElementById('err');
  var btn = document.getElementById('send');
  var H = { apikey: AG.key, Authorization: 'Bearer ' + AG.key };

  // Earliest checkout date = today; prefill island from ?island=
  var d = f.elements.checkout_date;
  var t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  d.min = t.toISOString().slice(0, 10);

  function showErr(m) { err.textContent = m; err.hidden = false; err.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

  // Shrink the photo on the phone before upload (max 1600px JPEG).
  function shrink(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(url); resolve(b || file); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  function uploadPhoto(file) {
    return shrink(file).then(function (blob) {
      var id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      var path = new Date().toISOString().slice(0, 10) + '/' + id + '.jpg';
      return fetch(AG.url + '/storage/v1/object/aloha-gives-photos/' + path, {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, H), body: blob
      }).then(function (r) {
        if (!r.ok) return null; // photo is optional; never block the donation
        return AG.url + '/storage/v1/object/public/aloha-gives-photos/' + path;
      }).catch(function () { return null; });
    });
  }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    err.hidden = true;
    var el = f.elements;
    var items = Array.prototype.map.call(f.querySelectorAll('input[name=items]:checked'), function (x) { return x.value; });
    if (el.name.value.trim().length < 2) return showErr('Please add your name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.email.value.trim())) return showErr('Please add a valid email so we can set up the pickup.');
    if (el.area.value.trim().length < 2) return showErr('Please add your hotel or rental area.');
    if (!el.checkout_date.value) return showErr('Please add your checkout date.');
    if (!items.length && !el.other_items.value.trim()) return showErr('Please check at least one item, or add it under Other.');

    btn.disabled = true; btn.textContent = 'Sending…';
    var file = el.photo.files && el.photo.files[0];
    (file ? uploadPhoto(file) : Promise.resolve(null)).then(function (photoUrl) {
      var p = {
        name: el.name.value, email: el.email.value, phone: el.phone.value, island: el.island.value,
        area: el.area.value, checkout_date: el.checkout_date.value, pickup_window: el.pickup_window.value,
        items: items, other_items: el.other_items.value, note: el.note.value, website: el.website.value,
        photo_url: photoUrl
      };
      return fetch(AG.url + '/rest/v1/rpc/ag_submit_donation', {
        method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify({ p: p })
      });
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && j.message) || 'Something went wrong.');
        window.location.href = '/gives/thank-you/';
      });
    }).catch(function (x) {
      btn.disabled = false; btn.textContent = 'Send my donation';
      showErr((x && x.message ? x.message : 'Something went wrong.') + ' If it keeps happening, email alohakammy@gmail.com.');
    });
  });
})();
