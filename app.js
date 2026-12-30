// ===== Data statis (silakan ubah untuk pengujian) =====
const DATA_DATE = new Date(2026, 10, 22); // 22 November 2026

const baseOrders = [
  {
    day: 0, id: 'PSN-1003', name: 'Nadia Putri', phone: '0800 0000 1003', time: '09.00', method: 'Diambil',
    type: 'Paket B', boxes: 20, done: true, note: '',
    items: [
      { name: 'Air Mineral 330 ml', qty: 20, checked: true },
      { name: 'Danish Strawberry / Blueberry', short: 'Danish', qty: 20, checked: true },
      { name: 'Macaron (random flavor)', qty: 20, checked: true }
    ]
  },
  {
    day: 0, id: 'PSN-1928', name: 'Budi Santoso', phone: '0813 5500 1288', time: '10.00', method: 'Diantar',
    type: 'Custom', boxes: 60, done: false, note: '',
    items: [
      { name: 'Pain au Chocolate', sub: '2 pcs per box', qty: 120, checked: false },
      { name: 'Croissant Mini', qty: 60, checked: false },
      { name: 'Danish Strawberry / Blueberry', short: 'Danish', qty: 60, checked: false }
    ]
  }
];

// Salinan baru setiap kali uji coba diulang
const initialOrders = () => structuredClone([...baseOrders, ...DUMMY_ORDERS]).map(o => {
  o.scale = o.boxes > 50 ? 'Partai Besar' : o.boxes >= 20 ? 'Partai Kecil' : 'Snack Box';
  o.desc = `${o.type} - ${o.scale} - ${o.boxes} Box`;
  o.queueDesc = o.type === 'Custom' ? `Custom - ${o.items.length} jenis - ${o.scale} - ${o.boxes} Box` : o.desc;
  return o;
});

// ===== Pembaruan pesanan (data statis, tanggal 22 November) =====
const newOrderItems = () => ['Pain au Chocolate', 'Tiramisu', 'Mini Juice Orange'].map(name => ({ name, qty: 30, checked: false }));
baseOrders.push({ day: 0, id: 'PSN-2101', name: 'Rina Wulandari', phone: '0800 0000 2101', time: '14.00', method: 'Diambil',
  type: 'Paket C', boxes: 30, done: false, note: '', items: newOrderItems() });

const initialUpdates = () => [{
  id: 'PSN-2101', tag: 'Baru', clock: '08.15',
  text: 'Pesanan baru dari Rina Wulandari: Paket C, 30 box, diambil 14.00.',
  delta: Object.fromEntries(newOrderItems().map(i => [i.name, i.qty]))
}];

let orders = initialOrders();
let updates = initialUpdates();

const tagOf = id => {
  const u = updates.find(x => x.id === id && !x.read);
  return u ? `<em class="tag">${u.tag}</em>` : '';
};

function renderUpdates() {
  const unread = updates.filter(u => !u.read).length;
  $('updates').hidden = !updates.length || dayOffset !== 0;
  $('updates').classList.toggle('unread', unread > 0);
  $('updates').innerHTML = `
    <div class="updates-head">
      <h3>Pembaruan Pesanan ${unread ? `<em class="tag">${unread} belum dibaca</em>` : ''}</h3>
      ${unread ? '<button id="read">Tandai sudah dibaca</button>' : ''}
    </div>
    <ul>${updates.map(u => `<li><span><b>${u.clock} - ${u.id}</b> ${u.text}</span><button class="link" data-update="${u.id}">lihat pesanan</button></li>`).join('')}</ul>`;
}
let page = 'antrean', selected = 'PSN-1928', filter = 'Semua', query = '', dayOffset = 0, onYes = null;

const $ = id => document.getElementById(id);
const todays = () => orders.filter(o => o.day === dayOffset).sort((a, b) => a.time.localeCompare(b.time));
function dateOf(offset) {
  const d = new Date(DATA_DATE);
  d.setDate(d.getDate() + offset);
  return d;
}
const fmtDate = offset => dateOf(offset).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
function goToDay(offset) {
  dayOffset = offset;
  const list = todays();
  selected = (list.find(o => !o.done) || list[0] || {}).id;
  filter = 'Semua'; query = ''; $('search').value = '';
  render();
}
const find = id => orders.find(o => o.id === id);
const itemName = i => i.short || i.name;

function status(o) {
  if (o.day < 0) return { text: 'Selesai', short: 'Selesai', cls: 'selesai' };
  if (!o.done) return { text: 'Dalam Persiapan', short: 'Persiapan', cls: '' };
  return o.method === 'Diantar'
    ? { text: 'Siap Diantar', short: 'Siap Diantar', cls: 'diantar' }
    : { text: 'Siap Diambil', short: 'Siap Diambil', cls: 'diambil' };
}

// ===== Antrean Produksi =====
function renderQueue() {
  const list = todays();
  const all = {};
  list.forEach(o => o.items.forEach(i => { all[i.name] = (all[i.name] || 0) + i.qty; }));
  const names = Object.keys(all);
  const total = Object.values(all).reduce((a, b) => a + b, 0);
  const top = names.sort((a, b) => all[b] - all[a])[0];

  $('stats').innerHTML = [
    ['Jenis item', names.length, 'menu berbeda'],
    ['Total produk', total, 'pcs perlu disiapkan'],
    ['Kebutuhan terbesar', top ? all[top] : 0, top ? top.toLowerCase() : '-'],
    ['Total Pesanan hari ini', list.length, `Pesanan - ${list.reduce((a, o) => a + o.boxes, 0)} box`]
  ].map(([h, v, s]) => `<div class="stat"><h4>${h}</h4><strong>${v}</strong><span>${s}</span></div>`).join('');

  $('queue').innerHTML = list.map((o, n) => `
    <li>
      <span>${String(n + 1).padStart(2, '0')}</span>
      <span class="time"><b>${o.time}</b>${o.method === 'Diambil' ? 'Ambil di toko' : o.method}</span>
      <span><b>${o.id}</b> ${tagOf(o.id)}<br>${o.name}<br>${o.queueDesc}</span>
      <span class="badge ${status(o).cls}">${status(o).text}</span>
      <button class="link" data-open="${o.id}">lihat detail pesanan</button>
    </li>`).join('') || '<li class="empty" style="display:block">Tidak ada pesanan pada tanggal ini.</li>';

  // Daftar kebutuhan hanya menghitung pesanan yang belum selesai.
  // Selama masih ada yang belum selesai, tampilkan total hari ini (sesuai desain).
  const pending = list.some(o => !o.done);
  $('needs').innerHTML = pending
    ? names.map(n => {
        const d = updates.filter(u => !u.read && dayOffset === 0).reduce((a, u) => a + (u.delta[n] || 0), 0);
        return `<tr class="${d ? 'changed' : ''}"><td>${n}</td><td>${all[n]} pcs${d ? ` <em class="tag">${d > 0 ? '+' : ''}${d}</em>` : ''}</td></tr>`;
      }).join('')
    : `<tr><td colspan="2" class="empty">${list.length ? 'Semua produksi sudah selesai.' : 'Belum ada kebutuhan.'}</td></tr>`;
}

// ===== Pengemasan Pesanan =====
function visibleOrders() {
  return todays().filter(o => {
    const match = `${o.id} ${o.name} ${o.desc}`.toLowerCase().includes(query.toLowerCase());
    if (filter === 'Persiapan') return match && !o.done;
    if (filter === 'Diambil' || filter === 'Diantar') return match && o.method === filter;
    return match;
  });
}

function renderList() {
  $('filters').innerHTML = ['Semua', 'Persiapan', 'Diambil', 'Diantar']
    .map(f => `<button data-filter="${f}" class="${f === filter ? 'active' : ''}">${f}</button>`).join('');
  $('orders').innerHTML = visibleOrders().map(o => `
    <button class="order ${o.id === selected ? 'active' : ''}" data-select="${o.id}">
      <span class="time"><span>${o.time}</span><span>${o.method}</span></span>
      <span>
        <span class="name"><span>${o.name} ${tagOf(o.id)}</span><span class="badge ${status(o).cls}">${status(o).short}</span></span>
        <small>${o.desc}</small>
      </span>
    </button>`).join('') || '<p class="empty">Pesanan tidak ditemukan.</p>';
}

const identityHTML = o => `
  <div class="identity">
    <h4 class="section" style="margin:0">Identitas Kemasan</h4>
    <p class="hint">Informasi minimal pada setiap pesanan yang telah dikemas</p>
    <div class="label">
      <div><b>${o.id} &bull; ${o.name}</b><span>${o.phone}</span></div>
      <div><span>${o.type} - ${o.scale}</span><span>${o.boxes} box</span></div>
      <div><span>${o.items.map(i => `${i.qty} pcs ${itemName(i)}`).join(' - ')}</span></div>
      <div><span>${o.method}</span><span>${fmtDate(o.day)} - ${o.time} WIB</span></div>
    </div>
  </div>`;

const instructionHTML = o => `
  <div class="instr">
    <h4 class="section" style="margin:0">Instruksi Pengemasan</h4>
    <p class="hint">Kemas sesuai ketentuan ${o.type.toLowerCase()}</p>
    <dl>
      <div><dt>Jenis</dt><dd>${o.type}</dd></div>
      <div><dt>Skala</dt><dd>${o.scale}</dd></div>
      <div><dt>Jumlah</dt><dd>${o.boxes} Box</dd></div>
      <div><dt>Label</dt><dd>${o.id}</dd></div>
    </dl>
  </div>`;

function renderDetail() {
  const o = todays().find(x => x.id === selected);
  if (!o) { $('detail').innerHTML = '<p class="empty">Tidak ada pesanan untuk ditampilkan.</p>'; return; }
  const ready = o.items.every(i => i.checked);
  const target = o.method === 'Diantar' ? 'diantar' : 'diambil';

  $('detail').innerHTML = `
    <h3>Detail Pengemasan</h3>
    <p class="code">${o.id}</p>
    <dl class="info">
      <div><dt>Nama pemesan</dt><dd>${o.name}</dd></div>
      <div><dt>Nomor Telepon</dt><dd>${o.phone}</dd></div>
      <div><dt>Tanggal &amp; Jam Penyerahan</dt><dd>${fmtDate(o.day)}, ${o.time} WIB</dd></div>
      <div><dt>Metode Penyerahan</dt><dd>${o.method}</dd></div>
    </dl>
    <h4 class="section">Kebutuhan Produksi</h4>
    <p class="hint">Centang item setelah selesai disiapkan</p>
    ${o.items.map((i, n) => `
      <label class="item">
        <input type="checkbox" data-item="${n}" ${i.checked ? 'checked' : ''} ${o.done ? 'disabled' : ''}>
        <span>${itemName(i)}${i.sub ? `<small>${i.sub}</small>` : ''}</span>
        <span class="qty">${i.qty} pcs</span>
      </label>`).join('')}
    ${instructionHTML(o)}
    ${identityHTML(o)}
    <h4 style="margin-top:8px"><label for="note">Catatan Dapur</label></h4>
    <textarea id="note" placeholder="Tambahkan catatan jika diperlukan..."></textarea>
    <div class="actions">
      <button class="mark" id="mark" ${!ready || o.done ? 'disabled' : ''}>${o.done ? 'Pesanan Telah Selesai' : `Tandai siap ${target}`}</button>
      <button class="print" id="print" ${ready ? '' : 'disabled'}>Cetak identitas kemasan</button>
    </div>
    <p class="foot">Selesaikan semua item sebelum menandai pesanan siap</p>`;
  $('note').value = o.note;
}

// ===== Umum =====
function render() {
  $('title').textContent = page === 'antrean' ? 'Antrean Produksi' : 'Pengemasan Pesanan';
  $('date').textContent = dateOf(dayOffset).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('page-antrean').hidden = page !== 'antrean';
  $('page-kemas').hidden = page !== 'kemas';
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  renderUpdates();
  renderQueue();
  renderList();
  renderDetail();
}

function ask(body, question, action) {
  $('modal-body').innerHTML = body;
  $('question').textContent = question;
  onYes = action;
  $('modal').hidden = false;
  $('no').focus();
}
const closeModal = () => { $('modal').hidden = true; onYes = null; };

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.page) { page = b.dataset.page; render(); }
  else if (b.dataset.open) { selected = b.dataset.open; page = 'kemas'; filter = 'Semua'; query = ''; $('search').value = ''; render(); window.scrollTo(0, 0); }
  else if (b.dataset.select) { selected = b.dataset.select; render(); }
  else if (b.dataset.filter) { filter = b.dataset.filter; renderList(); }
  else if (b.id === 'prev') goToDay(dayOffset - 1);
  else if (b.id === 'next') goToDay(dayOffset + 1);
  else if (b.id === 'read') { updates.forEach(u => { u.read = true; }); render(); }
  else if (b.dataset.update) { dayOffset = 0; selected = b.dataset.update; page = 'kemas'; filter = 'Semua'; query = ''; $('search').value = ''; render(); }
  else if (b.id === 'reset') { updates = initialUpdates(); orders = initialOrders(); selected = 'PSN-1928'; page = 'antrean'; filter = 'Semua'; query = ''; dayOffset = 0; $('search').value = ''; render(); }
  else if (b.id === 'mark') {
    const o = find(selected);
    const rows = o.items.map(i => `<label class="item"><input type="checkbox" checked disabled><span>${itemName(i)}</span><span class="qty">${i.qty} pcs</span></label>`).join('');
    ask(rows + instructionHTML(o), 'Apakah yakin untuk menandai kemasan?', () => { o.done = true; render(); });
  }
  else if (b.id === 'print') {
    const o = find(selected);
    ask(identityHTML(o), 'Apakah yakin untuk mencetak identitas kemasan?', () => { $('print-area').innerHTML = identityHTML(o); window.print(); });
  }
  else if (b.id === 'yes') { const action = onYes; closeModal(); if (action) action(); }
  else if (b.id === 'no') closeModal();
});

document.addEventListener('change', e => {
  if (e.target.dataset.item !== undefined) {
    const n = e.target.dataset.item;
    find(selected).items[n].checked = e.target.checked;
    renderDetail();
    document.querySelector(`[data-item="${n}"]`).focus({ preventScroll: true });
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'search') { query = e.target.value; renderList(); }
  if (e.target.id === 'note') find(selected).note = e.target.value;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

render();
