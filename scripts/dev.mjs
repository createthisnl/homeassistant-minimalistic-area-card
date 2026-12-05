import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const composeFile = fileURLToPath(new URL('../.devcontainer/compose.yaml', import.meta.url));
const hasComposePlugin = spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' }).status === 0;
const executable = hasComposePlugin ? 'docker' : 'docker-compose';
const prefix = hasComposePlugin ? ['compose'] : [];

function compose(args) {
  const result = spawnSync(
    executable,
    [...prefix, '--ansi', 'never', '--progress', 'plain', '-f', composeFile, ...args],
    {
      cwd: workspace,
      stdio: 'inherit',
    },
  );
  if (result.error) {
    console.error('Docker Compose is unavailable. Start Docker Desktop or Colima, then retry.');
  }
  if (result.status !== 0) process.exit(result.status || 1);
}

switch (process.argv[2]) {
  case 'up':
    compose(['up', '--detach', '--build', '--quiet-pull', '--wait', '--wait-timeout', '300']);
    console.log('\nHome Assistant: http://localhost:9123\nExamples: http://localhost:9123/card-examples/sections');
    break;
  case 'down':
    compose(['down']);
    break;
  case 'restart':
    compose(['restart']);
    break;
  case 'status':
    compose(['ps']);
    break;
  case 'config':
    compose(['config', '--quiet']);
    break;
  case 'logs':
    compose(['logs', '--follow', '--tail', '100']);
    break;
  case 'check':
    compose(['exec', '-T', 'card-dev', 'npm', 'run', 'check']);
    compose([
      'exec',
      '-T',
      'homeassistant',
      'python',
      '-m',
      'homeassistant',
      '--script',
      'check_config',
      '--config',
      '/config',
    ]);
    break;
  case 'build':
    compose(['exec', '-T', 'card-dev', 'npm', 'run', 'build']);
    mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
    compose([
      'cp',
      'card-dev:/workspace/dist/better-minimalistic-area-card.js',
      'dist/better-minimalistic-area-card.js',
    ]);
    console.log('\nProduction bundle: dist/better-minimalistic-area-card.js');
    break;
  default:
    console.error('Usage: node scripts/dev.mjs up|down|restart|status|config|logs|check|build');
    process.exitCode = 1;
}
