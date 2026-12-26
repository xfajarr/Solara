(function () {
  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var completionTimer = 0;
  var done = false;

  function onCalmChange() {
    if (calm.matches) completeEntrance();
  }

  function completeEntrance() {
    if (done) return;
    done = true;
    clearTimeout(completionTimer);
    clearTimeout(window.__atlasEntranceFallback);
    root.classList.remove('entrance-pending', 'entrance-playing');
    root.dataset.entrance = 'complete';
    document.dispatchEvent(new CustomEvent('atlas:entrance-complete'));
    calm.removeEventListener('change', onCalmChange);
  }

  function playEntrance() {
    if (done) return;
    if (calm.matches) {
      completeEntrance();
      return;
    }
    calm.addEventListener('change', onCalmChange);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (done) return;
        root.classList.add('entrance-playing');
        root.classList.remove('entrance-pending');
        completionTimer = setTimeout(completeEntrance, 1700);
      });
    });
  }

  if (!document.fonts || !document.fonts.ready) {
    playEntrance();
    return;
  }

  Promise.race([
    document.fonts.ready,
    new Promise(function (resolve) { setTimeout(resolve, 250); })
  ]).then(playEntrance, playEntrance);
})();

(function () {
  var panel = document.getElementById('finder');
  if (!panel) return;

  var QUERY = 'Bonds';
  var LOOP = 5200;
  var TYPE_STEP = 58;
  var ENTRY = 780;

  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var video = document.querySelector('.hero__video');
  var input = document.getElementById('expert-search');
  var hintEl = document.getElementById('demo-hint');
  var typedEl = document.getElementById('demo-typed');
  var roles = Array.prototype.slice.call(panel.querySelectorAll('.role'));
  var experts = Array.prototype.slice.call(panel.querySelectorAll('.expert'));
  var count = panel.querySelector('.finder__count');
  var toggle = document.getElementById('country-toggle');
  var menu = document.getElementById('country-menu');
  var label = document.getElementById('country-label');
  var options = Array.prototype.slice.call(menu.querySelectorAll('.country__option'));

  var raf = 0;
  var origin = 0;
  var cursor = 0;
  var timers = [];
  var running = false;
  var inView = true;

  function size(state, duration) {
    panel.style.setProperty('--finder-dur', duration + 'ms');
    panel.dataset.state = state;
  }

  function reveal(el, on) {
    el.classList.toggle('is-revealed', on);
  }

  function revealEach(list, on) {
    list.forEach(function (el) { reveal(el, on); });
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function hint(visible) {
    hintEl.classList.toggle('is-hidden', !visible);
    typedEl.classList.toggle('is-out', visible);
  }

  function type(instant) {
    clearTimers();
    typedEl.textContent = '';
    hint(false);
    QUERY.split('').forEach(function (letter, index) {
      var char = document.createElement('span');
      char.className = instant ? 'char is-in' : 'char';
      char.textContent = letter;
      typedEl.appendChild(char);
      if (!instant) {
        timers.push(setTimeout(function () { char.classList.add('is-in'); }, index * TYPE_STEP));
      }
    });
    if (instant && !input.value) input.value = QUERY;
  }

  var steps = [
    [0, function () { revealEach(experts, false); reveal(count, false); }],
    [70, function () { size('collapsed', 667); }],
    [350, function () { hint(true); }],
    [1060, function () { type(false); }],
    [1380, function () { size('suggestions', 900); }],
    [1620, function () { reveal(roles[0], true); }],
    [1790, function () { reveal(roles[1], true); }],
    [1960, function () { reveal(roles[2], true); }],
    [2850, function () { revealEach(roles, false); }],
    [3200, function () { size('results', 1520); }],
    [3370, function () { reveal(experts[0], true); }],
    [3570, function () { reveal(experts[1], true); }],
    [3770, function () { reveal(experts[2], true); }],
    [4270, function () { reveal(count, true); }]
  ];

  function tick(now) {
    var elapsed = now - origin;
    if (elapsed >= LOOP) {
      origin = now;
      cursor = 0;
      elapsed = 0;
    }
    while (cursor < steps.length && steps[cursor][0] <= elapsed) {
      steps[cursor][1]();
      cursor += 1;
    }
    raf = requestAnimationFrame(tick);
  }

  function resume(at) {
    cancelAnimationFrame(raf);
    origin = performance.now() - at;
    cursor = 0;
    while (cursor < steps.length && steps[cursor][0] < at) cursor += 1;
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimers();
  }

  function settleCollapsed() {
    revealEach(roles, false);
    revealEach(experts, false);
    reveal(count, false);
    typedEl.textContent = '';
    hint(true);
    size('collapsed', 0);
  }

  function startDemo(fromEntrance) {
    if (running || panel.dataset.userOwned === 'true') return;
    running = true;
    panel.classList.add('is-demo');
    if (fromEntrance) {
      revealEach(roles, false);
      revealEach(experts, true);
      reveal(count, true);
      typedEl.textContent = '';
      hint(true);
      size('results', 0);
      if (inView) resume(0);
      return;
    }
    settleCollapsed();
    if (inView) resume(ENTRY);
  }

  function stopDemo() {
    if (panel.dataset.userOwned === 'true') return;
    panel.dataset.userOwned = 'true';
    running = false;
    pause();
    panel.classList.remove('is-demo');
    type(true);
    syncQuery();
    size('full', 420);
  }

  ['pointerdown', 'focusin', 'keydown'].forEach(function (name) {
    panel.addEventListener(name, stopDemo);
  });

  function enableAmbientMotion() {
    root.classList.add('continuous-motion');
    if (!video) return;
    var playing = video.play();
    if (playing && playing.catch) playing.catch(function () {});
  }

  function disableAmbientMotion() {
    root.classList.remove('continuous-motion');
    if (video) video.pause();
  }

  function applyMotionPreference(fromEntrance) {
    if (calm.matches) {
      running = false;
      pause();
      panel.classList.remove('is-demo');
      disableAmbientMotion();
      type(true);
      syncQuery();
      size('full', 0);
      return;
    }
    if (root.dataset.entrance !== 'complete') return;
    enableAmbientMotion();
    startDemo(fromEntrance);
  }

  applyMotionPreference(false);
  document.addEventListener('atlas:entrance-complete', function () {
    applyMotionPreference(true);
  }, { once: true });
  calm.addEventListener('change', function () {
    applyMotionPreference(false);
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var visible = entries[entries.length - 1].isIntersecting;
      if (visible === inView) return;
      inView = visible;
      if (!running) return;
      if (!inView) {
        pause();
        return;
      }
      settleCollapsed();
      resume(ENTRY);
    }, { threshold: 0.15 }).observe(panel);
  }

  var USDC_ISSUER = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
  var DEFAULT_SHELVES = ['bonds', 'stocks', 'metals'];
  var catalog = [];
  try {
    catalog = JSON.parse(document.getElementById('finder-catalog').textContent);
  } catch (error) {
    catalog = [];
  }
  var shelfNames = {};
  var shelfOrder = [];
  catalog.forEach(function (asset) {
    if (!shelfNames[asset.shelf]) shelfOrder.push(asset.shelf);
    shelfNames[asset.shelf] = asset.shelfTitle;
  });
  var state = { query: '', shelf: 'all' };
  var countLink = count.querySelector('a');
  var quoteTimer = 0;
  var quoteRun = 0;

  function rank(asset) {
    if (!state.query) return 1;
    var code = asset.code.toLowerCase();
    if (code === state.query) return 5;
    if (code.indexOf(state.query) === 0) return 4;
    if (asset.want.toLowerCase().indexOf(state.query) !== -1) return 3;
    if ((asset.name + ' ' + asset.shelfTitle).toLowerCase().indexOf(state.query) !== -1) return 2;
    return 0;
  }

  function search(shelf) {
    return catalog
      .map(function (asset, index) { return { asset: asset, rank: rank(asset), index: index }; })
      .filter(function (item) { return item.rank > 0 && (shelf === 'all' || item.asset.shelf === shelf); })
      .sort(function (a, b) { return b.rank - a.rank || a.index - b.index; })
      .map(function (item) { return item.asset; });
  }

  function fillRow(row, asset) {
    row.hidden = !asset;
    if (!asset) return;
    var image = row.querySelector('.avatar');
    image.src = '/' + asset.icon;
    image.className = 'avatar' + (asset.art ? ' avatar--art' : '') + (asset.logo ? ' avatar--logo' : '') + (asset.dark ? ' avatar--dark' : '');
    row.querySelector('.expert__name').textContent = asset.code;
    row.querySelector('.expert__meta').textContent = asset.want.charAt(0).toUpperCase() + asset.want.slice(1);
    var rate = row.querySelector('.expert__rate');
    var kind = row.querySelector('.expert__type');
    rate.dataset.id = asset.id;
    rate.dataset.access = asset.access;
    rate.textContent = asset.access === 'venue' ? 'On Soroswap' : asset.access === 'issuer' ? 'Issuer only' : asset.issuerName;
    kind.textContent = asset.access === 'venue' ? 'Stock token' : asset.shelfTitle;
    var go = row.querySelector('.expert__go');
    go.href = '/app?want=' + encodeURIComponent(asset.code);
    go.setAttribute('aria-label', 'Open ' + asset.code + ' in the app');
  }

  function fillRoles(found) {
    var shelves = [];
    if (state.query) {
      found.forEach(function (asset) {
        if (shelves.indexOf(asset.shelf) === -1) shelves.push(asset.shelf);
      });
    }
    DEFAULT_SHELVES.concat(shelfOrder).forEach(function (id) {
      if (shelves.length < roles.length && shelves.indexOf(id) === -1 && shelfNames[id]) shelves.push(id);
    });
    roles.forEach(function (role, index) {
      var id = shelves[index];
      role.hidden = !id;
      if (!id) return;
      role.dataset.shelf = id;
      role.textContent = shelfNames[id];
      role.setAttribute('aria-pressed', String(state.shelf === id));
    });
  }

  function loadQuotes(shown) {
    var quotable = shown.filter(function (asset) { return asset.access === 'quote' && asset.id !== 'native'; });
    var wantsXlm = shown.some(function (asset) { return asset.id === 'native'; });
    var destinations = quotable.map(function (asset) { return asset.id; }).concat(wantsXlm ? ['native'] : []);
    var run = ++quoteRun;
    if (!destinations.length || !window.fetch) return;
    var url = 'https://horizon.stellar.org/paths/strict-send?source_asset_type=credit_alphanum4&source_asset_code=USDC' +
      '&source_asset_issuer=' + USDC_ISSUER + '&source_amount=100&destination_assets=' + encodeURIComponent(destinations.join(','));
    fetch(url)
      .then(function (response) { return response.ok ? response.json() : Promise.reject(response.status); })
      .then(function (data) {
        if (run !== quoteRun) return;
        var best = {};
        data._embedded.records.forEach(function (record) {
          var id = record.destination_asset_type === 'native' ? 'native' : record.destination_asset_code + ':' + record.destination_asset_issuer;
          var out = Number(record.destination_amount);
          if (out > (best[id] || 0)) best[id] = out;
        });
        experts.forEach(function (row) {
          var rate = row.querySelector('.expert__rate');
          var out = best[rate.dataset.id];
          if (!out) {
            if (!row.hidden && rate.dataset.access === 'quote') rate.textContent = 'No sellers now';
            return;
          }
          var digits = out >= 1000 ? 0 : out >= 1 ? 2 : 4;
          rate.textContent = '≈ ' + new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(out);
          row.querySelector('.expert__type').textContent = row.querySelector('.expert__name').textContent + ' per 100 USDC';
        });
      })
      .catch(function () {});
  }

  function renderSearch() {
    if (!catalog.length) return;
    var found = search(state.shelf);
    var shown = found.slice(0, experts.length);
    experts.forEach(function (row, index) { fillRow(row, shown[index]); });
    fillRoles(search('all'));
    countLink.textContent = !found.length
      ? 'No match. See every asset in the app'
      : found.length > shown.length ? 'See all ' + found.length + ' in the app' : 'See every asset in the app';
    clearTimeout(quoteTimer);
    quoteTimer = setTimeout(function () { loadQuotes(shown); }, 300);
  }

  function syncQuery() {
    if (!state) return;
    state.query = input.value.trim().toLowerCase();
    renderSearch();
  }

  function syncScope() {
    options.forEach(function (option) {
      var active = option.dataset.country === state.shelf;
      option.setAttribute('aria-selected', String(active));
      if (active) label.textContent = option.textContent;
    });
  }

  input.addEventListener('input', syncQuery);

  roles.forEach(function (role) {
    role.addEventListener('click', function () {
      state.shelf = state.shelf === role.dataset.shelf ? 'all' : role.dataset.shelf;
      syncScope();
      renderSearch();
    });
  });

  syncQuery();

  function selectedOption() {
    return menu.querySelector('[aria-selected="true"]') || options[0];
  }

  function setCountryMenu(open, restoreFocus) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) selectedOption().focus();
    else if (restoreFocus) toggle.focus();
  }

  function chooseCountry(option) {
    state.shelf = option.dataset.country;
    syncScope();
    setCountryMenu(false, true);
    renderSearch();
  }

  toggle.addEventListener('click', function () {
    setCountryMenu(menu.hidden, false);
  });

  options.forEach(function (option) {
    option.addEventListener('click', function () { chooseCountry(option); });
  });

  menu.addEventListener('keydown', function (event) {
    var index = options.indexOf(document.activeElement);
    if (index === -1) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      chooseCountry(options[index]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      var step = event.key === 'ArrowDown' ? 1 : -1;
      options[(index + step + options.length) % options.length].focus();
    }
  });

  document.addEventListener('click', function (event) {
    if (!menu.hidden && !event.target.closest('.country')) setCountryMenu(false, false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !menu.hidden) setCountryMenu(false, true);
  });
})();

(function () {
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('primary-menu');
  if (!nav || !toggle || !menu) return;

  var responsiveMenu = window.matchMedia('(max-width:1080px)');

  function setMenu(open, restoreFocus) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    if (!open && restoreFocus) toggle.focus();
  }

  function isOpen() {
    return menu.classList.contains('is-open');
  }

  toggle.addEventListener('click', function () {
    setMenu(!isOpen(), false);
  });

  menu.addEventListener('click', function (event) {
    if (event.target.closest('a')) setMenu(false, false);
  });

  document.addEventListener('pointerdown', function (event) {
    if (responsiveMenu.matches && isOpen() && !nav.contains(event.target)) setMenu(false, false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen()) setMenu(false, true);
  });

  responsiveMenu.addEventListener('change', function () {
    if (!responsiveMenu.matches) setMenu(false, false);
  });
})();

(function () {
  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var features = Array.prototype.slice.call(document.querySelectorAll('.feature'));
  var titles = Array.prototype.slice.call(document.querySelectorAll('.showcase__title'));
  var figures = Array.prototype.slice.call(document.querySelectorAll('.showcase__figure'));

  if (!features.length && !titles.length) return;
  if (!('IntersectionObserver' in window) || calm.matches) return;

  var targets = features.concat(titles);
  var pending = targets.length;
  var safetyNet = 0;
  var settleTimer = 0;
  var finished = false;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) revealTarget(entry.target);
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -10% 0px' });

  root.classList.add('scroll-reveal-ready');
  targets.forEach(function (target) { observer.observe(target); });
  safetyNet = setTimeout(revealAll, 3000);
  calm.addEventListener('change', onCalmChange);

  function mark(target) {
    target.classList.add('is-revealed');
    var pair = figures[titles.indexOf(target)];
    if (pair) pair.classList.add('is-revealed');
  }

  function revealTarget(target) {
    if (finished || target.classList.contains('is-revealed')) return;
    mark(target);
    observer.unobserve(target);
    pending -= 1;
    if (pending > 0) return;
    clearTimeout(safetyNet);
    settleTimer = setTimeout(finish, 1400);
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(safetyNet);
    clearTimeout(settleTimer);
    observer.disconnect();
    root.classList.remove('scroll-reveal-ready');
    calm.removeEventListener('change', onCalmChange);
  }

  function revealAll() {
    targets.forEach(mark);
    figures.forEach(function (figure) { figure.classList.add('is-revealed'); });
    finish();
  }

  function onCalmChange() {
    if (calm.matches) revealAll();
  }
})();
