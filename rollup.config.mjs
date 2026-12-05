import commonjs from '@rollup/plugin-commonjs';
import nodeResolve from '@rollup/plugin-node-resolve';
import babel from '@rollup/plugin-babel';
import terser from '@rollup/plugin-terser';
import serve from 'rollup-plugin-serve';
import json from '@rollup/plugin-json';
import ignore from 'rollup-plugin-ignore';
import devCache from './rollup-plugins/dev-cache.mjs';

export function createConfig({ development = false } = {}) {
  return {
    input: 'src/minimalistic-area-card.ts',
    strictDeprecations: true,
    watch: development
      ? {
          clearScreen: false,
          include: ['src/**', 'package.json'],
          chokidar: { usePolling: true, interval: 300 },
        }
      : undefined,
    output: {
      format: 'es',
      ...(development
        ? { dir: 'dist', entryFileNames: 'better-minimalistic-area-card.[hash].js' }
        : { file: 'dist/better-minimalistic-area-card.js' }),
      inlineDynamicImports: true,
      sourcemap: development,
    },
    plugins: [
      nodeResolve({ extensions: ['.mjs', '.js', '.json', '.ts'] }),
      commonjs(),
      json(),
      // Type-check separately with tsc. Babel only strips TypeScript here,
      // avoiding the TypeScript plugin's compiler watchers in one-shot builds.
      babel({
        babelHelpers: 'bundled',
        extensions: ['.ts'],
        exclude: 'node_modules/**',
        babelrc: false,
        configFile: false,
        presets: [['@babel/preset-typescript', { allowDeclareFields: true }]],
        plugins: [
          ['@babel/plugin-proposal-decorators', { legacy: true }],
          ['@babel/plugin-transform-class-properties', { loose: true }],
        ],
      }),
      ignore(['@material/web'], { commonjsBugFix: true }),
      development && devCache(),
      development &&
        serve({
          contentBase: './dist',
          host: '0.0.0.0',
          port: 6001,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }),
      !development && terser({ maxWorkers: 2 }),
    ],
  };
}

export default createConfig();
