// Starts the decision model (scripts/jev-local.sh serve) for its launchd agent. launchd's /bin/sh
// isn't allowed to read ~/Documents, but node is, and what node starts is too.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const child = spawn('/bin/sh', [path.join(root, 'scripts/jev-local.sh'), 'serve'], { cwd: root, stdio: 'inherit' });
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => child.kill(sig));
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
