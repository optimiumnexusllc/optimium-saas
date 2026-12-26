#!/usr/bin/env node
/**
 * Generate Master Translations Script
 *
 * This script runs formatjs extract and then transforms the output
 * into a format suitable for syncing with the backend.
 *
 * The master.json file contains all translation keys with their
 * default messages and descriptions.
 *
 * Usage:
 *   node scripts/generateMasterTranslations.js
 *
 * Output:
 *   packages/webapp-libs/webapp-core/src/translations/master.json
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const LIBS_PATH = path.join(__dirname, '../../webapp-libs');
const IGNORED = /\.d\.ts$|\.(spec|stories)\.tsx?$|\/(__generated|__tests__|tests)\//;

const OUTPUT_PATH = path.join(
  __dirname,
  '../../webapp-libs/webapp-core/src/translations/master.json'
);

const EN_TRANSLATIONS_PATH = path.join(
  __dirname,
  '../../webapp-libs/webapp-core/src/translations/en.json'
);

function generateMasterTranslations() {
  console.log('🔍 Extracting translations from source files...');
  console.log('');

  try {
    // Every library is included: a hand-written list silently forgets the new ones
    const root = path.join(__dirname, '..');
    const sources = ['src', ...fs.readdirSync(LIBS_PATH).map((name) => `../webapp-libs/${name}/src`)]
      .filter((source) => fs.existsSync(path.join(root, source)))
      .flatMap((source) =>
        fs.readdirSync(path.join(root, source), { recursive: true }).map((file) => path.join(source, file))
      )
      .filter((file) => /\.tsx?$/.test(file) && !IGNORED.test(file));

    execFileSync('npx', ['formatjs', 'extract', ...sources, '--out-file', OUTPUT_PATH, '--throws'], {
      cwd: root,
      stdio: 'inherit',
    });

    // Check if the file was created
    if (!fs.existsSync(OUTPUT_PATH)) {
      throw new Error('Master translations file was not created');
    }

    // Read and count keys
    const content = fs.readFileSync(OUTPUT_PATH, 'utf8');
    const translations = JSON.parse(content);
    const keyCount = Object.keys(translations).length;
    if (!keyCount) throw new Error('No text was found');

    console.log('');
    console.log('✅ Master translations generated successfully!');
    console.log(`   Output: ${OUTPUT_PATH}`);
    console.log(`   Keys:   ${keyCount}`);
    console.log('');

    // Also update en.json with the same content for bundled fallback
    fs.writeFileSync(EN_TRANSLATIONS_PATH, content, 'utf8');
    console.log(`   Also updated: ${EN_TRANSLATIONS_PATH}`);
    console.log('');

    return true;

  } catch (error) {
    console.error('❌ Failed to generate master translations (see above).');
    process.exit(1);
  }
}

generateMasterTranslations();

