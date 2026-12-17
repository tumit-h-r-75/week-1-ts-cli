// Day 3 practice: 5 users at once, then their posts at once, one wrong URL on
// purpose, and a 3 second limit on every request.
//   npx tsx practice/day3-async/jsonplaceholder.ts
const API = 'https://jsonplaceholder.typicode.com';
const TIMEOUT_MS = 3000;

interface User {
  id: number;
  name: string;
}
interface Post {
  id: number;
  userId: number;
  title: string;
}

async function getJson(url: string): Promise<unknown> {
  // AbortController by hand (AbortSignal.timeout does the same in one line)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`${res.status} for ${url}`); // fetch does NOT throw on 404
    return await res.json(); // return await, so the catch below also covers this line
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`timed out after ${TIMEOUT_MS} ms: ${url}`);
    }
    throw error;
  } finally {
    clearTimeout(timer); // always clean up the timer
  }
}

// quick shape checks without a library (Zod does this properly on Day 4)
const isUser = (v: unknown): v is User =>
  typeof v === 'object' && v !== null && 'id' in v && 'name' in v;
const isPostList = (v: unknown): v is Post[] => Array.isArray(v);

const started = performance.now();

// 1) five users in parallel; user 999 does not exist -> 404
const ids = [1, 2, 3, 999, 5];
const userResults = await Promise.allSettled(ids.map((id) => getJson(`${API}/users/${id}`)));

const users: User[] = [];
userResults.forEach((r, i) => {
  if (r.status === 'fulfilled' && isUser(r.value)) users.push(r.value);
  else if (r.status === 'rejected') {
    const reason: unknown = r.reason;
    console.log(`user ${ids[i]} failed: ${reason instanceof Error ? reason.message : String(reason)}`);
  }
});
console.log(`got ${users.length} of ${ids.length} users in ${Math.round(performance.now() - started)} ms`);

// 2) their posts, also in parallel (depends on step 1, so it comes after)
const postLists = await Promise.all(
  users.map(async (u) => {
    const data = await getJson(`${API}/posts?userId=${u.id}`);
    return { user: u.name, posts: isPostList(data) ? data : [] };
  }),
);
console.table(
  postLists.map(({ user, posts }) => ({ user, posts: posts.length, first: posts[0]?.title.slice(0, 40) })),
);

// 3) a request that is too slow: a 2 s delay with a tiny limit
try {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 200);
  await fetch('https://httpbin.org/delay/2', { signal: controller.signal });
} catch (error) {
  console.log('slow request cancelled:', error instanceof Error ? error.name : error);
}

// 4) a URL that can't even connect
try {
  await getJson('https://this-domain-does-not-exist.invalid/users');
} catch (error) {
  console.log('bad domain:', error instanceof Error ? `${error.message} (${String(error.cause ?? '')})` : error);
}

console.log(`total ${Math.round(performance.now() - started)} ms`);
