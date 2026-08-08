'use strict';
/**
 * Reads the raw Jest JSON results (reports/results.json, produced by `npm run test:report`)
 * and writes a human-readable markdown summary to reports/SUMMARY.md.
 */
const fs = require('fs');
const path = require('path');

const RESULTS_PATH = path.join(__dirname, '../reports/results.json');
const SUMMARY_PATH = path.join(__dirname, '../reports/SUMMARY.md');

if (!fs.existsSync(RESULTS_PATH)) {
  console.error(`No results file found at ${RESULTS_PATH}. Run "npm run test:report" first.`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf8'));

function statusIcon(status) {
  if (status === 'passed') return '✅';
  if (status === 'failed') return '❌';
  if (status === 'pending' || status === 'skipped') return '⏭️';
  return '❔';
}

const lines = [];
lines.push('# Inventory Store - E2E Test Report');
lines.push('');
lines.push(`Generated: ${new Date().toISOString()}`);
lines.push('');
lines.push('## Overall summary');
lines.push('');
lines.push(`- Test suites: ${raw.numTotalTestSuites} total, ${raw.numPassedTestSuites} passed, ${raw.numFailedTestSuites} failed`);
lines.push(`- Tests: ${raw.numTotalTests} total, ${raw.numPassedTests} passed, ${raw.numFailedTests} failed, ${raw.numPendingTests} pending`);
lines.push(`- Overall result: ${raw.success ? '✅ SUCCESS' : '❌ FAILURE'}`);
lines.push('');
lines.push('## Suite breakdown');
lines.push('');

for (const suite of raw.testResults) {
  const suiteName = path.relative(path.join(__dirname, '..'), suite.testFilePath || suite.name);
  const passed = suite.assertionResults.filter((t) => t.status === 'passed').length;
  const failed = suite.assertionResults.filter((t) => t.status === 'failed').length;
  const total = suite.assertionResults.length;
  lines.push(`### ${suiteName} (${passed}/${total} passed)`);
  lines.push('');
  for (const t of suite.assertionResults) {
    lines.push(`- ${statusIcon(t.status)} ${t.fullName}`);
    if (t.status === 'failed' && t.failureMessages && t.failureMessages.length) {
      const firstLine = t.failureMessages[0].split('\n')[0];
      lines.push(`  - \`${firstLine}\``);
    }
  }
  lines.push('');
  if (failed > 0) {
    lines.push(`> ${failed} failing test(s) in this suite.`);
    lines.push('');
  }
}

fs.writeFileSync(SUMMARY_PATH, lines.join('\n'));
console.log(`Markdown summary written to ${SUMMARY_PATH}`);
console.log(`HTML report available at ${path.join(__dirname, '../reports/report.html')}`);
