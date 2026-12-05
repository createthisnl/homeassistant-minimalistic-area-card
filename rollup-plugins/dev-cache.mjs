// The loader may be cached, but its manifest request always goes to the server.
// A content-hashed bundle URL bypasses both HTTP caching and the module cache.
export default function devCache() {
  return {
    name: 'development-cache-busting',
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find((output) => output.type === 'chunk' && output.isEntry);
      if (!entry) this.error('The development build has no entry module.');
      this.emitFile({
        type: 'asset',
        fileName: 'dev-manifest.json',
        source: JSON.stringify({ file: entry.fileName }) + '\n',
      });
      this.emitFile({
        type: 'asset',
        fileName: 'dev-loader.js',
        source: `const response = await fetch(new URL('./dev-manifest.json', import.meta.url), { cache: 'no-store' });
if (!response.ok) throw new Error('Unable to load the area card development manifest.');
const { file } = await response.json();
await import(new URL(file, import.meta.url).href);
`,
      });
    },
  };
}
