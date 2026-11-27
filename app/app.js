// Deal Check — the app logic: render the deal list, filters, sorting and the
// per-deal detail view. The deals themselves live in data.js; this file only
// reads them and turns them into the page. State lives in the URL hash so a
// filtered view or a single deal is a shareable link.

import { deals, meta } from './data.js';

const view = document.getElementById('view');
const searchInput = document.getElementById('search');
const chipsBox = document.getElementById('category-chips');
const storeFilter = document.getElementById('store-filter');
const discountFilter = document.getElementById('discount-filter');
const sortSelect = document.getElementById('sort');
const resultsLine = document.getElementById('results-line');
const boardMeta = document.getElementById('board-meta');

function discountOf(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

function savedOf(deal) {
  return deal.was - deal.price;
}

function money(n) {
  return '$' + n.toFixed(2).replace(/\.00$/, '');
}

function verdictClass(verdict) {
  if (verdict === 'Lowest ever') return 'verdict-lowest';
  if (verdict === 'Great price') return 'verdict-great';
  if (verdict === 'Fair deal') return 'verdict-fair';
  return 'verdict-routine';
}

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function dealCard(deal) {
  const off = discountOf(deal);
  return '<li class="card">' +
    '<div class="card-top"><p class="card-store">' + escapeHtml(deal.store) + ' · ' + escapeHtml(deal.category) + '</p>' +
    '<span class="off-badge">' + off + '% off</span></div>' +
    '<h3><a href="#/deal/' + deal.id + '">' + escapeHtml(deal.title) + '</a></h3>' +
    '<p class="price-row"><span class="price-now">' + money(deal.price) + '</span>' +
    '<span class="price-was">' + money(deal.was) + '</span>' +
    '<span class="price-save">Save ' + money(savedOf(deal)) + '</span></p>' +
    '<p class="verdict ' + verdictClass(deal.verdict) + '"><strong>' + escapeHtml(deal.verdict) + '</strong>' + escapeHtml(deal.verdictNote) + '</p>' +
    '<p class="card-source">Checked ' + escapeHtml(deal.checkedLabel) + ' · Price read from ' + escapeHtml(deal.source) + '</p>' +
    '<a class="card-link" href="' + escapeHtml(deal.url) + '" target="_blank" rel="noopener">View at ' + escapeHtml(deal.store) + '</a>' +
    '</li>';
}

function emptyState() {
  return '<div class="empty-state"><h2>No deals match those filters</h2>' +
    '<p>Try a different search, a wider discount range, or another category.</p>' +
    '<button class="chip" id="clear-filters" type="button">Clear all filters</button></div>';
}

function readState() {
  const hash = window.location.hash || '#/';
  const queryIndex = hash.indexOf('?');
  const params = new URLSearchParams(queryIndex >= 0 ? hash.slice(queryIndex + 1) : '');
  const path = queryIndex >= 0 ? hash.slice(2, queryIndex) : hash.slice(2);
  return {
    route: path,
    search: params.get('q') || '',
    category: params.get('category') || 'All',
    store: params.get('store') || 'All',
    minDiscount: Number(params.get('minDiscount') || discountFilter.value),
    sort: params.get('sort') || sortSelect.value,
  };
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.search) params.set('q', state.search);
  if (state.category !== 'All') params.set('category', state.category);
  if (state.store !== 'All') params.set('store', state.store);
  if (state.minDiscount > 0) params.set('minDiscount', String(state.minDiscount));
  if (state.sort !== 'discount') params.set('sort', state.sort);
  const query = params.toString();
  const next = '#/' + (query ? '?' + query : '');
  if (window.location.hash !== next) history.replaceState(null, '', next);
}

function applyFilters(state) {
  const needle = state.search.trim().toLowerCase();
  let list = deals.filter(function (deal) {
    if (state.category !== 'All' && deal.category !== state.category) return false;
    if (state.store !== 'All' && deal.store !== state.store) return false;
    if (discountOf(deal) < state.minDiscount) return false;
    if (needle && (deal.title + ' ' + deal.store + ' ' + deal.category).toLowerCase().indexOf(needle) === -1) return false;
    return true;
  });
  if (state.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
  else if (state.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
  else if (state.sort === 'savings') list.sort(function (a, b) { return savedOf(b) - savedOf(a); });
  else list.sort(function (a, b) { return discountOf(b) - discountOf(a); });
  return list;
}

function renderList(state) {
  document.body.classList.remove('detail-mode');
  const list = applyFilters(state);
  resultsLine.textContent = list.length === deals.length
    ? deals.length + ' verified deals · sorted by ' + sortLabel(state.sort)
    : list.length + ' of ' + deals.length + ' deals · sorted by ' + sortLabel(state.sort);
  if (list.length === 0) {
    view.innerHTML = emptyState();
    document.getElementById('clear-filters').addEventListener('click', clearFilters);
    return;
  }
  view.innerHTML = '<ul class="deal-grid">' + list.map(dealCard).join('') + '</ul>';
}

function sortLabel(sort) {
  if (sort === 'price-asc') return 'lowest price';
  if (sort === 'price-desc') return 'highest price';
  if (sort === 'savings') return 'most dollars saved';
  return 'biggest discount';
}

function renderDetail(id) {
  document.body.classList.add('detail-mode');
  const deal = deals.find(function (d) { return d.id === id; });
  if (!deal) {
    view.innerHTML = emptyState();
    document.getElementById('clear-filters').addEventListener('click', function () { window.location.hash = '#/'; });
    return;
  }
  const off = discountOf(deal);
  view.innerHTML = '<div class="detail">' +
    '<a class="back-link" href="#/">&larr; Back to all deals</a>' +
    '<article class="detail-card">' +
    '<p class="card-store">' + escapeHtml(deal.store) + ' · ' + escapeHtml(deal.category) + '</p>' +
    '<h2>' + escapeHtml(deal.title) + '</h2>' +
    '<p class="detail-price"><span class="price-now">' + money(deal.price) + '</span>' +
    '<span class="price-was">' + money(deal.was) + '</span>' +
    '<span class="off-badge">' + off + '% off · save ' + money(savedOf(deal)) + '</span></p>' +
    '<p class="verdict ' + verdictClass(deal.verdict) + '"><strong>' + escapeHtml(deal.verdict) + '</strong>' + escapeHtml(deal.verdictNote) + '</p>' +
    '<ul class="facts">' +
    '<li><strong>Store</strong>' + escapeHtml(deal.store) + '</li>' +
    '<li><strong>Category</strong>' + escapeHtml(deal.category) + '</li>' +
    '<li><strong>Checked</strong>' + escapeHtml(deal.checkedLabel) + '</li>' +
    '<li><strong>Price read from</strong>' + escapeHtml(deal.source) + '</li>' +
    '</ul>' +
    '<a class="card-link" href="' + escapeHtml(deal.url) + '" target="_blank" rel="noopener">View at ' + escapeHtml(deal.store) + '</a>' +
    '</article></div>';
}

function clearFilters() {
  searchInput.value = '';
  discountFilter.value = '0';
  sortSelect.value = 'discount';
  state.category = 'All';
  state.store = 'All';
  state.minDiscount = 0;
  state.sort = 'discount';
  syncControls();
  writeState(state);
  renderList(state);
}

function buildControls() {
  const categories = ['All'].concat(Array.from(new Set(deals.map(function (d) { return d.category; })))).sort();
  categories.forEach(function (category) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = category;
    button.setAttribute('aria-pressed', category === state.category ? 'true' : 'false');
    button.addEventListener('click', function () {
      state.category = category;
      syncControls();
      writeState(state);
      renderList(state);
    });
    chipsBox.appendChild(button);
  });
  const stores = ['All'].concat(Array.from(new Set(deals.map(function (d) { return d.store; })))).sort();
  stores.forEach(function (store) {
    const option = document.createElement('option');
    option.value = store;
    option.textContent = store === 'All' ? 'All stores' : store;
    storeFilter.appendChild(option);
  });
}

function syncControls() {
  searchInput.value = state.search;
  discountFilter.value = String(state.minDiscount);
  sortSelect.value = state.sort;
  storeFilter.value = state.store;
  chipsBox.querySelectorAll('.chip').forEach(function (button) {
    button.setAttribute('aria-pressed', button.textContent === state.category ? 'true' : 'false');
  });
}

function render() {
  state = readState();
  syncControls();
  if (state.route.indexOf('deal/') === 0) {
    renderDetail(state.route.slice(5));
  } else {
    renderList(state);
  }
}

let state = readState();

boardMeta.textContent = deals.length + ' verified deals · prices checked ' + meta.checkedLabel + ' · all prices in US dollars';
buildControls();
searchInput.addEventListener('input', function () {
  state.search = searchInput.value;
  writeState(state);
  renderList(state);
});
storeFilter.addEventListener('change', function () {
  state.store = storeFilter.value;
  writeState(state);
  renderList(state);
});
discountFilter.addEventListener('change', function () {
  state.minDiscount = Number(discountFilter.value);
  writeState(state);
  renderList(state);
});
sortSelect.addEventListener('change', function () {
  state.sort = sortSelect.value;
  writeState(state);
  renderList(state);
});
window.addEventListener('hashchange', render);
render();
