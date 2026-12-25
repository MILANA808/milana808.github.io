'use strict';
const fs = require('node:fs');
const { discoverFromTraining } = require('./t13_3_training_discovery.js');
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('usage: node t13_3_discover_cli.cjs TRAIN.json REPORT.json');
const report = discoverFromTraining(JSON.parse(fs.readFileSync(input, 'utf8')));
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
