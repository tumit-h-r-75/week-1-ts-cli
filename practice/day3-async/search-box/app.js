// Search box without any library (Day 3 practice).
// - waits until typing stops for 300 ms before calling the API (debounce)
// - cancels the previous request so an old slow answer can't replace a newer one
// - ONE click listener on the list instead of one per item (event delegation)
// - remembers the last searches in localStorage
// - loads the next page when the bottom of the list becomes visible (IntersectionObserver)
const API = 'https://dummyjson.com/products/search';
const PAGE_SIZE = 10;

const form = document.querySelector('#search-form');
const input = document.querySelector('#q');
const list = document.querySelector('#results');
const statusEl = document.querySelector('#status');
const recentEl = document.querySelector('#recent');
const sentinel = document.querySelector('#sentinel');

let state = { query: '', skip: 0, total: 0, loading: false };
let controller = null;

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

async function search(query, { append = false } = {}) {
  controller?.abort(); // stop the previous request
  controller = new AbortController();
  const skip = append ? state.skip : 0;
  state = { ...state, query, loading: true };
  statusEl.textContent = append ? 'Loading more...' : 'Searching...';

  const url = `${API}?q=${encodeURIComponent(query)}&limit=${PAGE_SIZE}&skip=${skip}&select=title,price,category,thumbnail`;
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`server answered ${res.status}`);
    const data = await res.json();
    if (!append) list.replaceChildren();
    data.products.forEach((p) => list.append(productItem(p)));
    state = { ...state, skip: skip + data.products.length, total: data.total, loading: false };
    statusEl.textContent =
      data.total === 0 ? `No products for "${query}".` : `Showing ${state.skip} of ${data.total}`;
    if (!append) saveRecent(query);
  } catch (error) {
    if (error.name === 'AbortError') return; // replaced by a newer search, not an error
    state = { ...state, loading: false };
    statusEl.textContent = `Could not search: ${error.message}`;
  }
}

function productItem(p) {
  // createElement + textContent instead of innerHTML: text from an API can't inject HTML
  const li = document.createElement('li');
  li.dataset.id = String(p.id);
  const img = document.createElement('img');
  img.src = p.thumbnail;
  img.alt = '';
  img.loading = 'lazy';
  const title = document.createElement('span');
  title.textContent = `${p.title} (${p.category})`;
  const price = document.createElement('span');
  price.className = 'price';
  price.textContent = `$${p.price}`;
  li.append(img, title, price);
  return li;
}

// event delegation: clicks on any <li> bubble up to the <ul>
list.addEventListener('click', (event) => {
  const item = event.target.closest('li[data-id]');
  if (!item) return;
  item.classList.toggle('saved');
});

input.addEventListener(
  'input',
  debounce(() => {
    const query = input.value.trim();
    if (query.length < 2) {
      controller?.abort();
      list.replaceChildren();
      statusEl.textContent = 'Type at least 2 letters.';
      return;
    }
    search(query);
  }, 300),
);

// Enter would reload the page without this
form.addEventListener('submit', (event) => event.preventDefault());

// ---- recent searches in localStorage (fine for this; never store tokens or passwords here)
const RECENT_KEY = 'recent-searches';

function readRecent() {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return []; // someone put broken JSON there
  }
}

function saveRecent(query) {
  const next = [query, ...readRecent().filter((q) => q !== query)].slice(0, 5);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  renderRecent();
}

function renderRecent() {
  const recent = readRecent();
  recentEl.replaceChildren();
  if (recent.length === 0) return;
  recentEl.append('Recent: ');
  recent.forEach((q) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.query = q;
    button.textContent = q;
    recentEl.append(button);
  });
}

recentEl.addEventListener('click', (event) => {
  const query = event.target.closest('button')?.dataset.query;
  if (!query) return;
  input.value = query;
  search(query);
});

// ---- infinite scroll: load the next page when the sentinel under the list is visible
const observer = new IntersectionObserver((entries) => {
  const visible = entries.some((e) => e.isIntersecting);
  if (visible && state.query && !state.loading && state.skip < state.total) {
    search(state.query, { append: true });
  }
});
observer.observe(sentinel);

renderRecent();
