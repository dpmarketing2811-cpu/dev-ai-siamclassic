import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface ExtractedPayin {
  documentType: string;
  documentDate: string;
  bankName: string;
  branchName: string;
  referenceNumber: string;
  amount: number;
  note: string;
  confidence: number;
}

export class MockAIService {
  /**
   * Simulates AI Extraction of Pay-in Slip
   */
  static async extractDocument(fileId: string, mode: string = 'success'): Promise<ExtractedPayin> {
    console.log(`[MockAIService] Extracting file ${fileId} in mode: ${mode}`);
    
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (mode === 'timeout') {
      throw new Error('AI extraction service timed out.');
    }
    if (mode === 'file_error') {
      throw new Error('Could not read file. Image is corrupted or unreadable.');
    }
    if (mode === 'invalid_format') {
      throw new Error('Unsupported document format.');
    }

    const confidence = mode === 'low_confidence' ? 0.45 : 0.92;
    const amount = mode === 'mismatch' ? 615000 : 620000;
    const note = mode === 'mismatch' 
      ? 'นำฝากล่าช้าเนื่องจากธนาคารปิด และเงินสดย่อยสำรองจ่าย 5,000 บาท' 
      : 'เงินสดนำฝากประจำวัน ยอดตรงตามบัญชี';

    return {
      documentType: 'payin',
      documentDate: '2026-07-08',
      bankName: 'ธนาคารกสิกรไทย',
      branchName: 'หาดใหญ่',
      referenceNumber: 'REF' + Math.floor(100000 + Math.random() * 900000),
      amount,
      note,
      confidence
    };
  }

  /**
   * Analyzes the context of a handwritten or typed note
   */
  static async analyzeNote(noteText: string): Promise<{ confidence: number; isRelevant: boolean; sentiment: string }> {
    if (!noteText) {
      return { confidence: 1.0, isRelevant: false, sentiment: 'neutral' };
    }
    
    const lowerText = noteText.toLowerCase();
    const keywords = ['ฝาก', 'ล่าช้า', 'ปิด', 'ไม่ครบ', 'โอนซ้ำ', 'สัญญาลักษณ์', 'คืน', 'ยอด', 'ส่วนต่าง', 'สลิป'];
    const hasKeyword = keywords.some(k => lowerText.includes(k));

    return {
      confidence: 0.88,
      isRelevant: hasKeyword || noteText.length > 10,
      sentiment: noteText.length > 5 ? 'informative' : 'neutral'
    };
  }

  /**
   * Normalizes document transaction rows into Canonical Model
   */
  static async normalizeData(submissionId: string): Promise<boolean> {
    console.log(`[MockAIService] Normalizing data for submission ${submissionId}`);
    
    const submission = await prisma.dailySubmission.findUnique({
      where: { id: submissionId },
      include: { files: true }
    });

    if (!submission) return false;

    // Remove existing normalized documents
    await prisma.normalizedDocument.deleteMany({
      where: { submissionId }
    });

    // Create a normalized document for Sales
    const hasSales = submission.files.some(f => f.categoryCode === 'SALES');
    if (hasSales) {
      const normDoc = await prisma.normalizedDocument.create({
        data: {
          submissionId,
          source: 'SALES',
          normalizedAt: new Date()
        }
      });

      // Insert typical transactions
      // Check if we have standard amounts (mismatches are simulated in specific runs)
      let salesAmount = 850000;
      let cashAmount = 620000;
      let transferAmount = 130000;
      let creditAmount = 100000;

      // Check notes or dates to align with mock cases
      if (submission.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
        // Case 26: Payin mismatch
        cashAmount = 620000;
        salesAmount = 850000;
      } else if (submission.notes?.includes('วงเงินเกินกำหนด')) {
        // Case 27: Credit Over
        creditAmount = 150000;
        salesAmount = 900000;
      }

      await prisma.normalizedTransaction.create({
        data: {
          normalizedDocumentId: normDoc.id,
          transactionDate: submission.documentDate,
          documentDate: submission.documentDate,
          branch: submission.branchCode,
          company: submission.companyCode,
          paymentType: 'MIXED',
          cashAmount,
          transferAmount,
          creditAmount,
          receivableAmount: creditAmount,
          totalAmount: salesAmount,
          confidence: 1.0
        }
      });
    }

    return true;
  }

  /**
   * Matches transactions automatically
   */
  static async matchTransactions(submissionId: string): Promise<number> {
    console.log(`[MockAIService] Matching transactions for submission ${submissionId}`);
    
    // Clear old matching results
    await prisma.matchingResult.deleteMany({
      where: { submissionId }
    });

    const submission = await prisma.dailySubmission.findUnique({
      where: { id: submissionId },
      include: { files: true }
    });
    if (!submission) return 0;

    let matchCount = 0;
    
    // Simulate matching logic based on submission properties
    const hasPayin = submission.files.some(f => f.categoryCode === 'PAYIN');
    const hasSales = submission.files.some(f => f.categoryCode === 'SALES');

    if (hasPayin && hasSales) {
      let cashToDeposit = 620000;
      let payinActual = 620000;
      let isMatched = true;

      if (submission.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
        payinActual = 615000;
        isMatched = false;
      }

      await prisma.matchingResult.create({
        data: {
          submissionId,
          matchType: 'EXACT_REF',
          matchScore: isMatched ? 1.0 : 0.4,
          matchedSource: `รายงานขายเงินสด: ${cashToDeposit.toLocaleString()} บาท`,
          matchedTarget: `ใบนำฝากสลิป: ${payinActual.toLocaleString()} บาท`,
          differenceAmount: payinActual - cashToDeposit,
          differenceDays: 0,
          manualConfirmed: isMatched
        }
      });
      matchCount++;
    }

    return matchCount;
  }

  /**
   * Generates natural language summary for the CEO/Manager
   */
  static async generateSummary(submissionId: string): Promise<string> {
    const issues = await prisma.auditIssue.findMany({
      where: { submissionId }
    });

    if (issues.length === 0) {
      return 'การตรวจสอบปกติ: ยอดขาย ยอดนำฝาก และยอดลูกหนี้ตรงกันทั้งหมด 100% ไม่พบข้อคลาดเคลื่อนที่มีความเสี่ยง';
    }

    const issuesSummaries = issues.map(iss => `- [${iss.severity.toUpperCase()}] ${iss.title}: ${iss.description}`).join('\n');
    return `ตรวจพบความผิดปกติจำนวน ${issues.length} รายการ ดังนี้:\n${issuesSummaries}\n\nกรุณาตรวจสอบรายละเอียดคำชี้แจงจากฝ่ายบัญชีก่อนกดอนุมัติ`;
  }
}
