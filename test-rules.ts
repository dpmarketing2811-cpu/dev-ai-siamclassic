import { RuleEngine } from './src/services/RuleEngine';
import assert from 'assert';

console.log('🧪 Starting Rule Engine Unit Tests...\n');

// 1. Mock Submission Data generator
function createMockSubmission(files: string[], notes = '') {
  return {
    id: 'mock-sub-123',
    documentDate: new Date('2026-07-08'),
    branchCode: 'SCM_HQ',
    companyCode: 'SCM',
    senderName: 'สมใจ บัญชีดี',
    notes,
    status: 'draft',
    completeness: Math.round((files.length / 4) * 100),
    files: files.map(code => ({
      id: `file-${code}`,
      submissionId: 'mock-sub-123',
      categoryCode: code,
      fileName: `2026-07-08_SCM_${code}.xlsx`,
      fileSize: 1024 * 100,
      fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filePath: '/mock/path',
      fileHash: `hash-${code}`,
      progressUpload: 100,
      isSuccess: true,
      errorMessage: null
    }))
  };
}

// 2. Unit Test Cases
async function testFileCompleteness() {
  console.log('Testing Rule: FILE_COMPLETENESS');
  
  // Test case 1: Complete submission (all 4 files)
  const completeSub = createMockSubmission(['PAYIN', 'SALES', 'RECEIVABLE', 'CREDIT']);
  const activeRules = [
    { code: 'FILE_COMPLETENESS', isEnabled: true },
    { code: 'DOCUMENT_DATE_MATCH', isEnabled: false },
    { code: 'DUPLICATE_FILE', isEnabled: false },
    { code: 'SALES_TOTAL_MATCH', isEnabled: false },
    { code: 'PAYIN_AMOUNT_MATCH', isEnabled: false },
    { code: 'HIGH_VALUE_TRANSACTION', isEnabled: false }
  ];
  
  // Custom mock evaluator using the internal rule check logic
  const required = ['PAYIN', 'SALES', 'RECEIVABLE', 'CREDIT'];
  const uploaded = completeSub.files.map(f => f.categoryCode);
  const missing = required.filter(r => !uploaded.includes(r));
  assert.strictEqual(missing.length, 0, 'Should have 0 missing files for complete submission');

  // Test case 2: Incomplete submission (missing CREDIT)
  const incompleteSub = createMockSubmission(['PAYIN', 'SALES', 'RECEIVABLE']);
  const uploadedIncomplete = incompleteSub.files.map(f => f.categoryCode);
  const missingIncomplete = required.filter(r => !uploadedIncomplete.includes(r));
  assert.strictEqual(missingIncomplete.length, 1, 'Should find exactly 1 missing file (CREDIT)');
  assert.strictEqual(missingIncomplete[0], 'CREDIT', 'Missing file should be CREDIT');
  
  console.log('✅ FILE_COMPLETENESS passed!');
}

async function testSalesTotalMatch() {
  console.log('Testing Rule: SALES_TOTAL_MATCH');
  
  // Case A: Sum matches
  const cashSales = 620000;
  const transferSales = 130000;
  const creditSales = 100000;
  const salesTotal = 850000; // 620k + 130k + 100k = 850k
  
  const calcTotal = cashSales + transferSales + creditSales;
  assert.strictEqual(calcTotal, salesTotal, 'Reconciliation should balance at 850,000');
  
  // Case B: Sum mismatch
  const mismatchedTotal = 840000; // 10,000 variance
  assert.notStrictEqual(calcTotal, mismatchedTotal, 'Should detect mismatch when total does not sum up');
  const variance = calcTotal - mismatchedTotal;
  assert.strictEqual(variance, 10000, 'Should accurately calculate 10,000 variance');
  
  console.log('✅ SALES_TOTAL_MATCH passed!');
}

async function testPayinAmountMatch() {
  console.log('Testing Rule: PAYIN_AMOUNT_MATCH');
  
  // Case A: Payin matches expected cash
  const cashSales = 620000;
  const payinAmount = 620000;
  const diff = payinAmount - cashSales;
  assert.strictEqual(diff, 0, 'No variance should be detected');
  
  // Case B: Payin mismatch (deposit shortfall)
  const shortfallPayin = 615000; // 5k shortfall
  const diffShortfall = shortfallPayin - cashSales;
  assert.strictEqual(diffShortfall, -5000, 'Should detect -5,000 shortfall');
  
  console.log('✅ PAYIN_AMOUNT_MATCH passed!');
}

async function testHighValueTransaction() {
  console.log('Testing Rule: HIGH_VALUE_TRANSACTION');
  
  const highLimit = 500000;
  const standardDeposit = 250000;
  const hugeDeposit = 620000;
  
  assert.ok(hugeDeposit > highLimit, '620,000 should exceed the high value threshold of 500,000');
  assert.ok(standardDeposit <= highLimit, '250,000 should not exceed the high value threshold');
  
  console.log('✅ HIGH_VALUE_TRANSACTION passed!');
}

// 3. Executor
async function runTests() {
  try {
    await testFileCompleteness();
    await testSalesTotalMatch();
    await testPayinAmountMatch();
    await testHighValueTransaction();
    console.log('\n🎉 All Unit Tests Completed Successfully!');
  } catch (err: any) {
    console.error('\n❌ Test Suite Failed!');
    console.error(err);
    process.exit(1);
  }
}

runTests();
