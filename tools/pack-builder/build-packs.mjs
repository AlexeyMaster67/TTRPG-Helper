#!/usr/bin/env node
/**
 * Runner script for Pack Builder
 */
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../');
const builderScript = path.join(__dirname, 'pack-builder.ts');

console.log('[PackBuilder Runner] Building JSON packs via Node TypeScript...');
const resNode = spawnSync(process.execPath, ['--experimental-strip-types', builderScript], {
  stdio: 'inherit',
  cwd: rootDir,
});

if (resNode.status !== 0) {
  console.error('[PackBuilder Runner] Failed to build JSON packs.');
  process.exit(resNode.status || 1);
}

const pyScript = path.join(__dirname, 'pack_builder.py');
console.log('\n[PackBuilder Runner] Building SQLite creatures.db and manifests via Python...');
const resPy = spawnSync('python', [pyScript, '--build-all'], {
  stdio: 'inherit',
  cwd: rootDir,
});

if (resPy.status !== 0) {
  console.warn('[PackBuilder Runner] Python step exited with status:', resPy.status);
}

// Sync built .pack.json bundles to public/packs/ for web & lazy starter pack loading
const outputDir = path.join(__dirname, 'output');
const publicPacksDir = path.join(rootDir, 'public', 'packs');
fs.mkdirSync(publicPacksDir, { recursive: true });

for (const fileName of fs.readdirSync(outputDir)) {
  if (fileName.endsWith('.pack.json')) {
    fs.copyFileSync(path.join(outputDir, fileName), path.join(publicPacksDir, fileName));
    console.log(`[PackBuilder Runner] Synced ${fileName} -> public/packs/${fileName}`);
  }
}

console.log('\n[PackBuilder Runner] Pack build complete!');
