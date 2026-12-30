// The one place to connect live data. No endpoint = the Coming Soon cover, and no request is made.
// Live contract (proposed, adjust when the server exists): GET -> {"items":[{"title","detail","value"}]}
const soonData = {
  source: 'coming-soon',
  endpoints: { matches: null, stats: null, players: null, teams: null, rankings: null },
  // Calls show() with loading, then exactly one of ready / empty / error. No endpoint: soon only.
  async load(key, show, get = fetch) {
    const url = this.endpoints[key];
    if (!url) return show({ state: 'soon' });
    show({ state: 'loading' });
    try {
      const res = await get(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(res.status);
      const { items } = await res.json();
      if (!Array.isArray(items)) throw new Error('bad shape');
      show(items.length ? { state: 'ready', items } : { state: 'empty' });
    } catch {
      show({ state: 'error' });
    }
  }
};
if (typeof module !== 'undefined') module.exports = soonData;
