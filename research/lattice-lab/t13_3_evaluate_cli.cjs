'use strict';
const fs = require('node:fs');
const { evaluateHoldout } = require('./t13_3_independent_evaluator.js');
const [reportPath, holdoutPath, outputPath] = process.argv.slice(2);
if (!reportPath || !holdoutPath || !outputPath) {
  throw new Error('usage: node t13_3_evaluate_cli.cjs REPORT.json HOLDOUT.json EVALUATION.json');
}
const result = evaluateHoldout(
  JSON.parse(fs.readFileSync(reportPath, 'utf8')),
  JSON.parse(fs.readFileSync(holdoutPath, 'utf8'))
);
fs.writeFileSync(outputPath, JSON.stringify(result, null, 2) + '\n');
