// await in a for loop runs one after another; Promise.all runs them together.
//   npx tsx practice/day3-async/sequential-vs-parallel.ts
const API = 'https://jsonplaceholder.typicode.com/users';
const ids = [1, 2, 3, 4, 5];

async function getUser(id: number): Promise<{ id: number; name: string }> {
  const res = await fetch(`${API}/${id}`, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()) as { id: number; name: string };
}

let t = performance.now();
const one: string[] = [];
for (const id of ids) {
  const u = await getUser(id); // waits for each before starting the next
  one.push(u.name);
}
console.log(`sequential: ${Math.round(performance.now() - t)} ms`);

t = performance.now();
const all = await Promise.all(ids.map((id) => getUser(id))); // all start at once
console.log(`parallel:   ${Math.round(performance.now() - t)} ms`);
console.log('same result:', JSON.stringify(one) === JSON.stringify(all.map((u) => u.name)));

// Forgetting await: you get a Promise, not the user
const oops = getUser(1);
console.log('without await:', oops instanceof Promise ? 'Promise { <pending> }' : oops);
await oops;
