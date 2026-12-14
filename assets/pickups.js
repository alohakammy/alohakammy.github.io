(function () {
  var H = { apikey: AG.key, Authorization: 'Bearer ' + AG.key, 'Content-Type': 'application/json' };
  var lock = document.getElementById('lock'), board = document.getElementById('board');
  var list = document.getElementById('list'), count = document.getElementById('count');
  var filter = 'open', rows = [];
  var LABEL = { new: 'New', scheduled: 'Scheduled', picked_up: 'Picked up', given_away: 'Given away', cancelled: 'Cancelled' };

  // Key comes once from the private link (#k=...), then lives on this phone.
  var m = location.hash.match(/k=([a-f0-9]+)/);
  if (m) { try { localStorage.setItem('ag_key', m[1]); } catch (e) {} history.replaceState(null, '', location.pathname); }
  var key = m ? m[1] : (function () { try { return localStorage.getItem('ag_key'); } catch (e) { return null; } })();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function day(d) { if (!d) return ''; var x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }

  function rpc(name, body) {
    return fetch(AG.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: H, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || 'Error'); return j; }); });
  }

  function load() {
    return rpc('ag_pickups', { p_key: key }).then(function (j) {
      rows = j; lock.hidden = true; board.hidden = false; render();
    }).catch(function () {
      try { localStorage.removeItem('ag_key'); } catch (e) {}
      board.hidden = true; lock.hidden = false;
      if (key) { var e = document.getElementById('keyerr'); e.textContent = "That key didn't work."; e.hidden = false; }
    });
  }

  function render() {
    var shown = rows.filter(function (r) {
      if (filter === 'all') return true;
      if (filter === 'open') return r.status === 'new' || r.status === 'scheduled';
      return r.status === filter;
    });
    count.textContent = shown.length + (shown.length === 1 ? ' donation' : ' donations');
    if (!shown.length) { list.innerHTML = '<div class="card soft"><p>Nothing here right now.</p></div>'; return; }
    list.innerHTML = shown.map(function (r) {
      var items = (r.items || []).concat(r.other_items ? [r.other_items] : []);
      var acts = ['scheduled', 'picked_up', 'given_away', 'cancelled'].map(function (s) {
        return '<button data-id="' + r.id + '" data-s="' + s + '" class="' + (r.status === s ? 'cur' : '') + '">' + LABEL[s] + '</button>';
      }).join('');
      return '<article class="pk">' +
        '<div class="pk-top"><div><h3>' + esc(r.area) + '</h3><p class="meta">' + esc(r.island) + ' · checkout ' + esc(day(r.checkout_date)) + (r.pickup_window ? ' · ' + esc(r.pickup_window) : '') + '</p></div>' +
        '<span class="badge ' + r.status + '">' + LABEL[r.status] + '</span></div>' +
        '<div class="items">' + items.map(function (i) { return '<span>' + esc(i) + '</span>'; }).join('') + '</div>' +
        (r.photo_url ? '<a href="' + esc(r.photo_url) + '" target="_blank" rel="noopener"><img src="' + esc(r.photo_url) + '" alt="Donation photo" loading="lazy"></a>' : '') +
        (r.note ? '<p class="meta">Note: ' + esc(r.note) + '</p>' : '') +
        '<p class="contact"><strong>' + esc(r.name) + '</strong><br><a href="mailto:' + esc(r.email) + '?subject=' + encodeURIComponent('Your Aloha Gives pickup') + '">Email</a>' +
        (r.phone ? '<a href="sms:' + esc(r.phone) + '">Text</a><a href="tel:' + esc(r.phone) + '">Call</a>' : '') + '</p>' +
        '<div class="acts">' + acts + '</div>' +
        '<textarea data-note="' + r.id + '" rows="1" placeholder="Private note, like pickup time">' + esc(r.staff_note || '') + '</textarea>' +
        '</article>';
    }).join('');
  }

  list.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-s]'); if (!b) return;
    var id = b.getAttribute('data-id'), s = b.getAttribute('data-s');
    b.disabled = true;
    rpc('ag_set_status', { p_key: key, p_id: id, p_status: s, p_note: null }).then(function () {
      rows.forEach(function (r) { if (r.id === id) r.status = s; }); render();
    }).catch(function () { b.disabled = false; alert('Could not update. Check your connection.'); });
  });
  list.addEventListener('change', function (e) {
    var t = e.target; if (!t.matches('textarea[data-note]')) return;
    var id = t.getAttribute('data-note'), r = rows.filter(function (x) { return x.id === id; })[0];
    rpc('ag_set_status', { p_key: key, p_id: id, p_status: r.status, p_note: t.value }).then(function () { r.staff_note = t.value; });
  });
  document.getElementById('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filter = b.getAttribute('data-f');
    Array.prototype.forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); });
    render();
  });
  document.getElementById('keybtn').addEventListener('click', function () {
    key = document.getElementById('keyin').value.trim();
    try { localStorage.setItem('ag_key', key); } catch (e) {}
    load();
  });

  if (key) load(); else lock.hidden = false;
})();
