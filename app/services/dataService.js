const cache = new Map();

export function loadJson(path) {
  if (!cache.has(path)) {
    const request = fetch(path)
      .then(response => {
        if (!response.ok) throw new Error(`Cannot load ${path} (HTTP ${response.status})`);
        return response.json();
      })
      .catch(error => {
        cache.delete(path);
        throw error;
      });
    cache.set(path, request);
  }
  return cache.get(path);
}
