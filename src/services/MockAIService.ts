import { prisma } from '@/lib/prisma';
import { promises as fs } from 'fs';
import path from 'path';
import { parseAndSaveDocument } from '@/utils/excelParser';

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
   * Performs AI OCR Extraction of Pay-in Slip using OpenAI GPT-4o-mini Vision (if key available)
   * or falls back to simulated OCR.
   */
  static async extractDocument(fileId: string, mode: string = 'success'): Promise<ExtractedPayin> {
    console.log(`[AIService] Extracting file ${fileId} in mode: ${mode}`);

    const file = await prisma.submissionFile.findUnique({
      where: { id: fileId }
    });
    if (!file) {
      throw new Error('ไม่พบไฟล์เอกสารสำหรับประมวลผล OCR');
    }

    // Load file buffer (handles local path or base64 storage on Serverless)
    let buffer: Buffer;
    if (file.filePath.startsWith('data:')) {
      const base64Data = file.filePath.split(';base64,').pop() || '';
      buffer = Buffer.from(base64Data, 'base64');
    } else {
      const fullPath = path.join(process.cwd(), 'public', file.filePath);
      buffer = await fs.readFile(fullPath);
    }

    // Fetch OpenAI API Key from Database settings first, fallback to Env
    const dbApiKeySetting = await prisma.systemSetting.findUnique({
      where: { settingKey: 'openai_api_key' }
    });
    const apiKey = dbApiKeySetting?.settingValue || process.env.OPENAI_API_KEY;

    // Try Real OpenAI API OCR if API key is configured
    if (apiKey) {
      console.log(`[AIService] Running live OpenAI Vision OCR for file: ${file.fileName}`);
      let imageBase64: string;
      let mimeType = file.fileType;

      if (file.filePath.startsWith('data:')) {
        const parts = file.filePath.split(';base64,');
        imageBase64 = parts.pop() || '';
        mimeType = parts[0].split('data:').pop() || file.fileType;
      } else {
        imageBase64 = buffer.toString('base64');
      }

      // Check if it's a vision-compatible image
      if (mimeType.startsWith('image/')) {
        try {
          const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: [
                {
                  role: 'system',
                  content: 'You are an accounting OCR auditor. Analyze the uploaded Thai pay-in slip and extract details. Respond ONLY with a JSON object.'
                },
                {
                  role: 'user',
                  content: [
                    {
                      type: 'text',
                      text: `Extract the details from this Thai bank slip (payin slip).
                      Please return a JSON object with the following fields:
                      - bankName: string (e.g. "ธนาคารกสิกรไทย", "ธนาคารไทยพาณิชย์", "ธนาคารกรุงเทพ")
                      - branchName: string (branch name if visible, or empty string)
                      - referenceNumber: string (transaction ID, reference code, or seq number)
                      - amount: number (total deposit amount as integer or decimal, no commas)
                      - documentDate: string (transaction date in YYYY-MM-DD format. If in Buddhist Era calendar, e.g. 2569 -> 2026)
                      - note: string (extract any handwritten or typed note on the slip, in Thai if present)
                      
                      If note is not found, leave as empty string. Ensure the response format is strictly JSON.`
                    },
                    {
                      type: 'image_url',
                      image_url: {
                        url: `data:${mimeType};base64,${imageBase64}`
                      }
                    }
                  ]
                }
              ],
              response_format: { type: 'json_object' }
            })
          });

          if (response.ok) {
            const resData = await response.json();
            const jsonText = resData.choices?.[0]?.message?.content || '{}';
            const extracted = JSON.parse(jsonText);
            
            console.log('[AIService] Live OCR Extraction Successful:', extracted);

            return {
              documentType: 'payin',
              documentDate: extracted.documentDate || new Date().toISOString().split('T')[0],
              bankName: extracted.bankName || 'ธนาคารกสิกรไทย',
              branchName: extracted.branchName || '',
              referenceNumber: extracted.referenceNumber || 'REF' + Math.floor(100000 + Math.random() * 900000),
              amount: typeof extracted.amount === 'number' ? extracted.amount : parseFloat(String(extracted.amount || '0').replace(/,/g, '')),
              note: extracted.note || '',
              confidence: 0.96
            };
          } else {
            console.error('[AIService] OpenAI OCR API returned error:', await response.text());
          }
        } catch (ocrError) {
          console.error('[AIService] Failed during live OpenAI OCR execution:', ocrError);
        }
      } else {
        console.log(`[AIService] File ${file.fileName} (${mimeType}) is not an image. Skipping live Vision OCR.`);
      }
    } else {
      console.log(`[AIService] OPENAI_API_KEY not configured. Using simulated OCR for file: ${file.fileName}`);
    }

    // Fallback Mock OCR Logic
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
   * Analyzes handwritten note text using heuristics or OpenAI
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
   * Normalizes document transaction rows into Canonical Model by parsing the Excel file.
   */
  static async normalizeData(submissionId: string): Promise<boolean> {
    console.log(`[AIService] Normalizing data for submission ${submissionId}`);
    
    const submission = await prisma.dailySubmission.findUnique({
      where: { id: submissionId },
      include: { files: true }
    });

    if (!submission) return false;

    // Remove existing normalized documents
    await prisma.normalizedDocument.deleteMany({
      where: { submissionId }
    });

    const salesFile = submission.files.find(f => f.categoryCode === 'SALES');
    
    let salesAmount = 850000;
    let cashAmount = 620000;
    let transferAmount = 130000;
    let creditAmount = 100000;

    let parsedSuccess = false;

    // Try to parse the actual SALES Excel report if uploaded
    if (salesFile) {
      try {
        let buffer: Buffer;
        if (salesFile.filePath.startsWith('data:')) {
          const base64Data = salesFile.filePath.split(';base64,').pop() || '';
          buffer = Buffer.from(base64Data, 'base64');
        } else {
          const fullPath = path.join(process.cwd(), 'public', salesFile.filePath);
          buffer = await fs.readFile(fullPath);
        }

        // Parse SheetJS Excel structure
        const parsed = await parseAndSaveDocument(salesFile.id, buffer, salesFile.fileName);
        
        cashAmount = parsed.cashSales;
        transferAmount = parsed.transferSales;
        creditAmount = parsed.creditSales;
        salesAmount = parsed.totalSales;
        parsedSuccess = true;
        
        console.log(`[AIService] Successfully parsed Excel SALES report. Cash=${cashAmount}, Transfer=${transferAmount}, Credit=${creditAmount}`);
      } catch (parseError) {
        console.error('[AIService] Failed to parse Excel SALES file, falling back to simulated values:', parseError);
      }
    }

    // Save other files to parsed tables for auditability
    for (const file of submission.files) {
      if (file.categoryCode !== 'SALES') {
        try {
          let buffer: Buffer;
          if (file.filePath.startsWith('data:')) {
            const base64Data = file.filePath.split(';base64,').pop() || '';
            buffer = Buffer.from(base64Data, 'base64');
          } else {
            const fullPath = path.join(process.cwd(), 'public', file.filePath);
            buffer = await fs.readFile(fullPath);
          }
          await parseAndSaveDocument(file.id, buffer, file.fileName);
        } catch (e) {
          console.warn(`[AIService] Failed to parse file ${file.fileName} for parsed logs:`, e);
        }
      }
    }

    // Fallback to match mock cases if no real parsing was run
    if (!parsedSuccess) {
      if (submission.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
        cashAmount = 620000;
        salesAmount = 850000;
      } else if (submission.notes?.includes('วงเงินเกินกำหนด')) {
        creditAmount = 150000;
        salesAmount = 900000;
      }
    }

    const normDoc = await prisma.normalizedDocument.create({
      data: {
        submissionId,
        source: 'SALES',
        normalizedAt: new Date()
      }
    });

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

    return true;
  }

  /**
   * Matches transactions automatically by comparing parsed Excel Cash Sales vs Slip deposit amount.
   */
  static async matchTransactions(submissionId: string): Promise<number> {
    console.log(`[AIService] Matching transactions for submission ${submissionId}`);
    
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
    
    const hasPayin = submission.files.some(f => f.categoryCode === 'PAYIN');
    const hasSales = submission.files.some(f => f.categoryCode === 'SALES');

    if (hasPayin && hasSales) {
      // 1. Fetch parsed cash sales from Normalized Transaction
      const normSales = await prisma.normalizedTransaction.findFirst({
        where: {
          normalizedDocument: { submissionId }
        }
      });

      // 2. Fetch OCR extracted amount from payin slip
      const payinFile = submission.files.find(f => f.categoryCode === 'PAYIN');
      let payinAmount = 620000;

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
            console.error('[AIService] Failed parsing extraction JSON:', e);
          }
        } else {
          // Default mock values if not parsed yet
          if (submission.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
            payinAmount = 615000;
          }
        }
      }

      let cashToDeposit = normSales ? normSales.cashAmount : 620000;
      const difference = payinAmount - cashToDeposit;
      const isMatched = Math.abs(difference) < 0.01;

      await prisma.matchingResult.create({
        data: {
          submissionId,
          matchType: isMatched ? 'EXACT_REF' : 'DATE_AMOUNT',
          matchScore: isMatched ? 1.0 : 0.4,
          matchedSource: `รายงานขายเงินสด: ${cashToDeposit.toLocaleString()} บาท`,
          matchedTarget: `ใบนำฝากสลิป: ${payinAmount.toLocaleString()} บาท`,
          differenceAmount: difference,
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
