import { AuditIssue } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface RuleIssue {
  issueCode: string;
  issueType: string;
  title: string;
  description: string;
  expectedValue?: string;
  actualValue?: string;
  differenceValue?: string;
  severity: string;
  riskScore: number;
}

export class RuleEngine {
  /**
   * Evaluates all active business rules for a submission
   */
  static async runAllRules(submissionId: string): Promise<RuleIssue[]> {
    console.log(`[RuleEngine] Running rules for submission ${submissionId}`);
    const issues: RuleIssue[] = [];

    const submission = await prisma.dailySubmission.findUnique({
      where: { id: submissionId },
      include: { files: true }
    });

    if (!submission) return [];

    // Get active rules config
    const activeRules = await prisma.auditRule.findMany({
      where: { isEnabled: true }
    });

    const isRuleEnabled = (code: string) => activeRules.some(r => r.code === code);

    // Rule 1: FILE_COMPLETENESS
    if (isRuleEnabled('FILE_COMPLETENESS')) {
      const required = ['PAYIN', 'SALES', 'RECEIVABLE', 'CREDIT'];
      const uploaded = submission.files.map(f => f.categoryCode);
      const missing = required.filter(r => !uploaded.includes(r));

      if (missing.length > 0) {
        const thaiNames: Record<string, string> = {
          PAYIN: 'ใบเพย์อิน + โน้ต',
          SALES: 'รายงานขายสิ้นวัน',
          RECEIVABLE: 'รายงานรับชำระหนี้',
          CREDIT: 'รายงานเครดิต'
        };
        const missingThai = missing.map(m => thaiNames[m] || m).join(', ');
        issues.push({
          issueCode: 'FILE_COMPLETENESS',
          issueType: 'missing_file',
          title: 'เอกสารประจำวันไม่ครบถ้วน',
          description: `ยังอัปโหลดไฟล์ไม่ครบทุกหมวดหมู่ ขาดหมวดหมู่: ${missingThai}`,
          expectedValue: '4 หมวดหมู่',
          actualValue: `${submission.files.length} หมวดหมู่`,
          severity: 'high',
          riskScore: 60
        });
      }
    }

    // Rule 2: DOCUMENT_DATE_MATCH
    if (isRuleEnabled('DOCUMENT_DATE_MATCH')) {
      const wrongDateFiles = submission.files.filter(file => {
        // Mock check: simulate files having mismatching dates by checking file names
        const submissionDateStr = submission.documentDate.toISOString().split('T')[0];
        return !file.fileName.includes(submissionDateStr);
      });

      if (wrongDateFiles.length > 0) {
        issues.push({
          issueCode: 'DOCUMENT_DATE_MATCH',
          issueType: 'date_mismatch',
          title: 'วันที่ในเอกสารไม่ตรงกับวันที่รายงาน',
          description: `พบไฟล์จำนวน ${wrongDateFiles.length} ไฟล์ ที่มีชื่อไฟล์ไม่ตรงกับวันที่นำส่งเอกสาร (${submission.documentDate.toISOString().split('T')[0]})`,
          expectedValue: submission.documentDate.toISOString().split('T')[0],
          actualValue: wrongDateFiles[0].fileName,
          severity: 'medium',
          riskScore: 30
        });
      }
    }

    // Rule 3: DUPLICATE_FILE
    if (isRuleEnabled('DUPLICATE_FILE')) {
      for (const file of submission.files) {
        const duplicate = await prisma.submissionFile.findFirst({
          where: {
            fileHash: file.fileHash,
            id: { not: file.id }
          }
        });
        if (duplicate) {
          issues.push({
            issueCode: 'DUPLICATE_FILE',
            issueType: 'duplicate_file',
            title: 'พบไฟล์อัปโหลดซ้ำซ้อน',
            description: `ไฟล์ "${file.fileName}" มีค่า File Hash (SHA-256) ซ้ำกับเอกสารที่เคยส่งมาแล้วในระบบ`,
            severity: 'high',
            riskScore: 70
          });
          break; // Avoid adding multiple duplicates
        }
      }
    }

    // Prepare calculations for financial reconciliation dynamically
    let salesTotal = 850000;
    let cashSales = 620000;
    let transferSales = 130000;
    let creditSales = 100000;
    let payinAmount = 620000;

    // Fetch parsed sales from Normalized Transaction
    const normSales = await prisma.normalizedTransaction.findFirst({
      where: {
        normalizedDocument: { submissionId }
      }
    });

    if (normSales) {
      cashSales = normSales.cashAmount;
      transferSales = normSales.transferAmount;
      creditSales = normSales.creditAmount;
      salesTotal = normSales.totalAmount;
    }

    // Fetch OCR extracted amount from payin slip
    const payinFile = submission.files.find(f => f.categoryCode === 'PAYIN');
    if (payinFile) {
      const extraction = await prisma.aiExtraction.findFirst({
        where: { fileId: payinFile.id },
        orderBy: { extractedAt: 'desc' }
      });
      if (extraction) {
        try {
          const data = JSON.parse(extraction.dataJson);
          payinAmount = data.amount || 620000;
        } catch (e) {
          console.error('[RuleEngine] Failed parsing extraction JSON:', e);
        }
      } else {
        // Fallback mock check if not parsed
        if (submission.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
          payinAmount = 615000;
        } else if (submission.notes?.includes('วงเงินเกินกำหนด')) {
          creditSales = 150000;
          salesTotal = 900000;
        }
      }
    }

    // Rule 4: SALES_TOTAL_MATCH
    if (isRuleEnabled('SALES_TOTAL_MATCH')) {
      const calcTotal = cashSales + transferSales + creditSales;
      if (calcTotal !== salesTotal) {
        issues.push({
          issueCode: 'SALES_TOTAL_MATCH',
          issueType: 'mismatch',
          title: 'ยอดรวมรายงานขายไม่สมดุล',
          description: `ยอดรวมในระบบรายงานคือ ${salesTotal.toLocaleString()} บาท แต่ผลรวมของ เงินสด (${cashSales.toLocaleString()}) + เงินโอน (${transferSales.toLocaleString()}) + เครดิต (${creditSales.toLocaleString()}) เท่ากับ ${calcTotal.toLocaleString()} บาท ส่วนต่าง ${Math.abs(salesTotal - calcTotal).toLocaleString()} บาท`,
          expectedValue: salesTotal.toString(),
          actualValue: calcTotal.toString(),
          differenceValue: (calcTotal - salesTotal).toString(),
          severity: 'critical',
          riskScore: 85
        });
      }
    }

    // Rule 5: PAYIN_AMOUNT_MATCH
    if (isRuleEnabled('PAYIN_AMOUNT_MATCH')) {
      const diff = payinAmount - cashSales;
      if (diff !== 0) {
        issues.push({
          issueCode: 'PAYIN_AMOUNT_MATCH',
          issueType: 'mismatch',
          title: 'ยอดนำฝากไม่ตรงกับเงินสดรับประจำวัน',
          description: `ยอดเงินสดที่ควรนำฝากตามรายงานขายคือ ${cashSales.toLocaleString()} บาท แต่นำฝากจริง ${payinAmount.toLocaleString()} บาท ขาดไป ${Math.abs(diff).toLocaleString()} บาท`,
          expectedValue: cashSales.toString(),
          actualValue: payinAmount.toString(),
          differenceValue: diff.toString(),
          severity: 'critical',
          riskScore: 80
        });
      }
    }

    // Rule 6: PAYIN_DELAY
    if (isRuleEnabled('PAYIN_DELAY')) {
      // Simulate delay for custom mock cases or specific dates
      if (submission.notes?.includes('ล่าช้า') || submission.notes?.includes('วันถัดไป')) {
        issues.push({
          issueCode: 'PAYIN_DELAY',
          issueType: 'delay',
          title: 'นำฝากเงินสดล่าช้ากว่ากำหนด',
          description: 'ยอดเงินนำฝากสลิปแสดงวันนำฝากล่าช้ากว่าวันขาย 1 วันทำการ (ฝากเงินล่าช้า)',
          expectedValue: 'ภายในวันที่ขาย',
          actualValue: 'ล่าช้า 1 วัน',
          severity: 'medium',
          riskScore: 40
        });
      }
    }

    // Rule 10: CREDIT_LIMIT_EXCEEDED
    if (isRuleEnabled('CREDIT_LIMIT_EXCEEDED') && submission.notes?.includes('วงเงินเกินกำหนด')) {
      issues.push({
        issueCode: 'CREDIT_LIMIT_EXCEEDED',
        issueType: 'limit_exceeded',
        title: 'ลูกค้ารับเครดิตเกินวงเงิน',
        description: `ลูกค้า 'บจก.ไทยสากล คอนกรีต' (รหัส: CUST-9021) มียอดซื้อเชื่อ 150,000.00 บาท ส่งผลให้มียอดค้างชำระสะสมรวม 150,000.00 บาท ซึ่งเกินวงเงินอนุมัติสูงสุด 100,000.00 บาท (เกินไป 50,000.00 บาท)`,
        expectedValue: '100000',
        actualValue: '150000',
        differenceValue: '50000',
        severity: 'high',
        riskScore: 65
      });
    }

    // Rule 11: OVERDUE_RECEIVABLE
    if (isRuleEnabled('OVERDUE_RECEIVABLE') && submission.notes?.includes('ลูกหนี้เกินกำหนด')) {
      issues.push({
        issueCode: 'OVERDUE_RECEIVABLE',
        issueType: 'overdue',
        title: 'ลูกหนี้ค้างชำระเกินกำหนด',
        description: `ลูกค้า 'หจก.รุ่งเรืองการค้า' (รหัส: CUST-4032) มียอดค้างชำระเกิน 28 วัน (มูลค่า 45,000.00 บาท) ยังไม่มีการเคลียร์รายการ`,
        expectedValue: '0',
        actualValue: '45000',
        differenceValue: '45000',
        severity: 'medium',
        riskScore: 45
      });
    }

    // Rule 14: HIGH_VALUE_TRANSACTION
    if (isRuleEnabled('HIGH_VALUE_TRANSACTION')) {
      const highLimit = 500000;
      if (payinAmount > highLimit) {
        issues.push({
          issueCode: 'HIGH_VALUE_TRANSACTION',
          issueType: 'high_value',
          title: 'ยอดนำฝากมีมูลค่าสูงผิดปกติ',
          description: `ยอดนำฝากเงินสดสูงกว่า ${highLimit.toLocaleString()} บาท (${payinAmount.toLocaleString()} บาท) ต้องใช้ความระมัดระวังในการสอบทาน`,
          expectedValue: `< ${highLimit.toString()}`,
          actualValue: payinAmount.toString(),
          severity: 'low',
          riskScore: 20
        });
      }
    }

    return issues;
  }

  /**
   * Applies rule checks and persists issues to database
   */
  static async executeAndSave(submissionId: string): Promise<number> {
    const issues = await this.runAllRules(submissionId);
    
    // Clear old issues that aren't addressed yet
    await prisma.auditIssue.deleteMany({
      where: { 
        submissionId,
        status: { in: ['open', 'review_accounting', 'review_manager'] }
      }
    });

    for (const issue of issues) {
      // Determine default assignment
      let assignedTo = 'accounting';
      let status = 'review_accounting';
      if (issue.severity === 'critical') {
        assignedTo = 'accounting_manager';
        status = 'review_manager';
      }

      await prisma.auditIssue.create({
        data: {
          submissionId,
          issueCode: issue.issueCode,
          issueType: issue.issueType,
          title: issue.title,
          description: issue.description,
          expectedValue: issue.expectedValue,
          actualValue: issue.actualValue,
          differenceValue: issue.differenceValue,
          severity: issue.severity,
          riskScore: issue.riskScore,
          confidence: 1.0,
          status,
          assignedTo
        }
      });
    }

    return issues.length;
  }
}
