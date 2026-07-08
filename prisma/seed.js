const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seeding...");

  // 1. Roles
  const roles = [
    { id: 'accounting', name: 'ฝ่ายบัญชี', description: 'ส่งไฟล์ประจำวัน ชี้แจงรายการผิดปกติ แนบหลักฐานเพิ่มเติม' },
    { id: 'accounting_manager', name: 'หัวหน้าฝ่ายบัญชี', description: 'อนุมัติ/ส่งกลับงาน ตรวจคำชี้แจง ปรับความเสี่ยง ตั้งค่ากฎ' },
    { id: 'ceo', name: 'CEO', description: 'ดู Dashboard ภาพรวม อนุมัติ/ส่งกลับงาน ปิดงานประจำวัน ติดตามความคืบหน้า AI' },
    { id: 'developer', name: 'Developer / Admin', description: 'ดูแลระบบทั้งหมด จัดการ Feature Flags ตั้งค่า Mock AI และประมวลผล Pipeline' }
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { id: r.id },
      update: r,
      create: r
    });
  }
  console.log("Roles seeded.");

  // 2. Users
  const users = [
    { email: 'accounting@siamclassic.local', passwordHash: 'mock_password_hash', name: 'สมใจ บัญชีดี', roleId: 'accounting' },
    { email: 'manager@siamclassic.local', passwordHash: 'mock_password_hash', name: 'มานะ หัวหน้าใหญ่', roleId: 'accounting_manager' },
    { email: 'ceo@siamclassic.local', passwordHash: 'mock_password_hash', name: 'วิชัย มั่งคั่ง (CEO)', roleId: 'ceo' },
    { email: 'developer@siamclassic.local', passwordHash: 'mock_password_hash', name: 'สมศักดิ์ พัฒนาระบบ', roleId: 'developer' }
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: u,
      create: u
    });
  }
  console.log("Users seeded.");

  // 3. Company & Branch
  const company = await prisma.company.upsert({
    where: { code: 'SCM' },
    update: { name: 'บริษัท สยามคลาสสิค จำกัด' },
    create: { name: 'บริษัท สยามคลาสสิค จำกัด', code: 'SCM' }
  });

  const branch = await prisma.branch.upsert({
    where: { code: 'SCM_HQ' },
    update: { name: 'สำนักงานใหญ่', companyId: company.id },
    create: { name: 'สำนักงานใหญ่', code: 'SCM_HQ', companyId: company.id }
  });
  console.log("Company and Branch seeded.");

  // 4. File Categories
  const categories = [
    { id: 'PAYIN', name: 'ใบเพย์อิน + โน้ต', code: 'PAYIN', allowedExtensions: '.jpg,.jpeg,.png,.pdf', maxSizeMb: 10 },
    { id: 'SALES', name: 'รายงานขายสิ้นวัน', code: 'SALES', allowedExtensions: '.xls,.xlsx,.csv,.pdf', maxSizeMb: 15 },
    { id: 'RECEIVABLE', name: 'รายงานรับชำระหนี้', code: 'RECEIVABLE', allowedExtensions: '.xls,.xlsx,.csv,.pdf', maxSizeMb: 15 },
    { id: 'CREDIT', name: 'รายงานเครดิต', code: 'CREDIT', allowedExtensions: '.xls,.xlsx,.csv,.pdf', maxSizeMb: 15 }
  ];

  for (const c of categories) {
    await prisma.fileCategory.upsert({
      where: { code: c.code },
      update: c,
      create: c
    });
  }
  console.log("File Categories seeded.");

  // 5. System Settings
  const settings = [
    { settingKey: 'company_name', settingValue: 'บริษัท สยามคลาสสิค จำกัด', description: 'ชื่อบริษัทหลัก' },
    { settingKey: 'retention_days', settingValue: '365', description: 'ระยะเวลาเก็บไฟล์เอกสาร (วัน)' },
    { settingKey: 'default_currency', settingValue: 'THB', description: 'สกุลเงินหลัก' }
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { settingKey: s.settingKey },
      update: s,
      create: s
    });
  }

  // 6. Feature Flags
  const flags = [
    { flagKey: 'AI_PIPELINE_STEP_01_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น รับไฟล์ประจำวัน' },
    { flagKey: 'AI_PIPELINE_STEP_02_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น ตรวจคุณภาพและความครบถ้วนของไฟล์' },
    { flagKey: 'AI_PIPELINE_STEP_03_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น แปลงไฟล์เป็นข้อมูลมาตรฐาน' },
    { flagKey: 'AI_PIPELINE_STEP_04_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น AI อ่านใบเพย์อินและโน้ต (Mock AI)' },
    { flagKey: 'AI_PIPELINE_STEP_05_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น จัดข้อมูลเข้ารูปแบบกลาง' },
    { flagKey: 'AI_PIPELINE_STEP_06_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น Data Matching' },
    { flagKey: 'AI_PIPELINE_STEP_07_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น ตรวจด้วยกฎธุรกิจ' },
    { flagKey: 'AI_PIPELINE_STEP_08_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น ตรวจความผิดปกติ' },
    { flagKey: 'AI_PIPELINE_STEP_09_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น Risk Scoring' },
    { flagKey: 'AI_PIPELINE_STEP_10_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น Accounting Review Workflow' },
    { flagKey: 'AI_PIPELINE_STEP_11_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น Manager Review Workflow' },
    { flagKey: 'AI_PIPELINE_STEP_12_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น CEO Decision Workflow' },
    { flagKey: 'AI_PIPELINE_STEP_13_ENABLED', isEnabled: true, description: 'เปิดใช้ขั้น Learning Dataset Extraction' }
  ];

  for (const f of flags) {
    await prisma.featureFlag.upsert({
      where: { flagKey: f.flagKey },
      update: f,
      create: f
    });
  }
  console.log("Feature Flags seeded.");

  // 7. Pipeline Steps
  const steps = [
    { stepCode: 'STEP_01', stepNumber: 1, stepName: 'รับไฟล์ประจำวัน', description: 'อัปโหลด จัดเก็บข้อมูล กำหนด Submission ID ตรวจสอบความถูกต้องของโครงสร้างไฟล์', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_02', stepNumber: 2, stepName: 'ตรวจคุณภาพและความครบถ้วนของไฟล์', description: 'ตรวจไฟล์เสีย ตรวจหาหมวดหมู่ไฟล์ที่ยังขาด ค้นหาไฟล์อัปโหลดซ้ำ', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_03', stepNumber: 3, stepName: 'แปลงไฟล์เป็นข้อมูลมาตรฐาน', description: 'ใช้ Parser ดึงข้อมูลดิบจาก Excel, CSV, PDF ให้อยู่ในตาราง', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_04', stepNumber: 4, stepName: 'AI อ่านใบเพย์อินและโน้ต', description: 'ใช้ Model วิเคราะห์รูปสลิป คัดลอกวันที่ ยอดโอน โน้ตชี้แจง และประเมินความมั่นใจ', status: 'pilot', progressPercent: 85, version: '0.9.2-beta' },
    { stepCode: 'STEP_05', stepNumber: 5, stepName: 'จัดข้อมูลเข้ารูปแบบกลาง', description: 'นำข้อมูลแต่ละแบบจับคู่เข้าโครงสร้าง Canonical (Normalizer)', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_06', stepNumber: 6, stepName: 'Data Matching', description: 'ระบบตรวจสอบการจับคู่รายงานขาย ยอดนำฝาก ยอดลูกหนี้ และสลิปโอน', status: 'active', progressPercent: 95, version: '1.0.1' },
    { stepCode: 'STEP_07', stepNumber: 7, stepName: 'ตรวจด้วยกฎธุรกิจ', description: 'คำนวณสูตรคณิตศาสตร์ ยอดขายสัมพันธ์ ยอดเพย์อินจริงเทียบยอดที่ควรฝาก', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_08', stepNumber: 8, stepName: 'ตรวจความผิดปกติ', description: 'ค้นหายอดขาดเกิน ฝากเงินล่าช้า รับชำระซ้ำ เครดิตเกินวงเงิน', status: 'developing', progressPercent: 60, version: '0.5.0-alpha' },
    { stepCode: 'STEP_09', stepNumber: 9, stepName: 'Risk Scoring', description: 'ประเมินระดับความเสี่ยง (ต่ำ, ปานกลาง, สูง, วิกฤต) ตามมูลค่าและประเภทความผิดปกติ', status: 'active', progressPercent: 90, version: '1.0.0' },
    { stepCode: 'STEP_10', stepNumber: 10, stepName: 'ฝ่ายบัญชีตรวจสอบ', description: 'ช่องทางส่งให้ฝ่ายบัญชีชี้แจงและยืนยันข้อผิดพลาด', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_11', stepNumber: 11, stepName: 'หัวหน้าบัญชีตรวจ', description: 'ระบบการตรวจสอบซ้ำและอนุมัติโดยหัวหน้าฝ่ายบัญชี', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_12', stepNumber: 12, stepName: 'CEO อนุมัติ', description: 'การนำเสนอรายงานและอนุมัติปิดงานประจำวันโดย CEO', status: 'active', progressPercent: 100, version: '1.0.0' },
    { stepCode: 'STEP_13', stepNumber: 13, stepName: 'เก็บผลเพื่อพัฒนา AI', description: 'จัดเก็บบันทึกการแก้ไขของคน (Human Feedback) เพื่อนำกลับไปเทรน AI', status: 'active', progressPercent: 100, version: '1.0.0' }
  ];

  for (const s of steps) {
    await prisma.aiPipelineStep.upsert({
      where: { stepCode: s.stepCode },
      update: s,
      create: s
    });
  }
  console.log("Pipeline Steps seeded.");

  // 8. Audit Rules
  const rules = [
    { code: 'FILE_COMPLETENESS', name: 'ตรวจความครบถ้วนของไฟล์', description: 'ต้องแนบไฟล์ครบถ้วนทั้ง 4 หมวดหลัก', category: 'submission', severity: 'high' },
    { code: 'DOCUMENT_DATE_MATCH', name: 'ตรวจวันที่เอกสาร', description: 'วันที่ในเอกสารต้องตรงกับวันที่เลือกส่งงาน', category: 'submission', severity: 'medium' },
    { code: 'DUPLICATE_FILE', name: 'ตรวจหาไฟล์ซ้ำ', description: 'ตรวจหาไฟล์ที่มี SHA-256 ซ้ำซ้อนกับในระบบ', category: 'submission', severity: 'high' },
    { code: 'SALES_TOTAL_MATCH', name: 'ตรวจยอดขายรวม', description: 'ยอดขายรวมต้องเท่ากับ เงินสด + เงินโอน + เครดิต', category: 'sales', severity: 'critical' },
    { code: 'PAYIN_AMOUNT_MATCH', name: 'ตรวจยอดเงินนำฝาก', description: 'ยอดสลิปเพย์อินต้องตรงกับยอดเงินสดที่ควรนำฝาก', category: 'payin', severity: 'critical' },
    { code: 'PAYIN_DELAY', name: 'ตรวจการฝากเงินล่าช้า', description: 'วันที่ในสลิปเพย์อินต้องไม่อัปเดตช้ากว่าวันขายเกิน 1 วัน', category: 'payin', severity: 'medium' },
    { code: 'RECEIVABLE_PAYMENT_MATCH', name: 'ตรวจรับชำระหนี้', description: 'ยอดรับชำระหนี้รวมต้องตรงกับรายการเคลียร์ยอดขายเชื่อในระบบ', category: 'receivable', severity: 'high' },
    { code: 'DUPLICATE_RECEIPT', name: 'ตรวจการรับชำระซ้ำ', description: 'ตรวจหาบิลขายหรือ Invoice ที่มีการบันทึกรับชำระซ้ำซ้อนกัน', category: 'receivable', severity: 'high' },
    { code: 'CREDIT_AMOUNT_MATCH', name: 'ตรวจยอดเครดิต', description: 'ยอดในรายงานเครดิตต้องตรงกับรายงานยอดขายเชื่อประจำวัน', category: 'credit', severity: 'medium' },
    { code: 'CREDIT_LIMIT_EXCEEDED', name: 'ตรวจวงเงินเครดิตเกิน', description: 'ยอดเครดิตสะสมของลูกค้าต้องไม่เกินวงเงินที่กำหนดไว้', category: 'credit', severity: 'high' },
    { code: 'OVERDUE_RECEIVABLE', name: 'ตรวจลูกหนี้ค้างชำระเกินกำหนด', description: 'ตรวจหาลูกหนี้ที่มียอดค้างชำระเกินกว่าระยะเวลาที่ตกลง (เช่น 28 วัน)', category: 'receivable', severity: 'medium' },
    { code: 'MISSING_NOTE', name: 'ขาดโน้ตชี้แจง', description: 'กรณีตรวจพบยอดคลาดเคลื่อน จำเป็นต้องมีโน้ตคำชี้แจงประกอบ', category: 'review', severity: 'high' },
    { code: 'NOTE_NOT_RELATED', name: 'โน้ตไม่สอดคล้อง', description: 'โน้ตชี้แจงต้องมีความยาวและเนื้อหาที่สอดคล้องกับหัวข้อปัญหา', category: 'review', severity: 'low' },
    { code: 'HIGH_VALUE_TRANSACTION', name: 'ตรวจยอดนำฝากมูลค่าสูง', description: 'รายการนำฝากหรือยอดธุรกรรมที่สูงกว่า 500,000 บาท ต้องได้รับการตรวจสอบเป็นพิเศษ', category: 'risk', severity: 'medium' }
  ];

  for (const ru of rules) {
    await prisma.auditRule.upsert({
      where: { code: ru.code },
      update: ru,
      create: ru
    });
  }
  console.log("Audit Rules seeded.");

  // Clear previous data for seeding fresh history
  await prisma.activityLog.deleteMany({});
  await prisma.auditIssue.deleteMany({});
  await prisma.dailySubmission.deleteMany({});

  // 9. Historical Submissions - 30 days
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - 30); // Start 30 days ago

  console.log("Generating 30 days of submission history...");

  for (let i = 1; i <= 30; i++) {
    const currentSubmissionDate = new Date(baseDate);
    currentSubmissionDate.setDate(currentSubmissionDate.getDate() + i);
    currentSubmissionDate.setHours(17, 0, 0, 0); // 5 PM submission time

    const dateStr = currentSubmissionDate.toISOString().split('T')[0];
    let status = 'completed';
    let completeness = 100;
    let notes = `ส่งเอกสารบัญชีประจำวันที่ ${dateStr} เรียบร้อยดี`;
    
    // Default standard amounts
    let salesTotal = 850000;
    let cashSales = 620000;
    let transferSales = 130000;
    let creditSales = 100000;
    let payinAmount = 620000; // Matches cash sales
    
    // We will build submission files list
    const fileList = [
      { categoryCode: 'PAYIN', fileName: `${dateStr}_SCM_PAYIN_001.pdf`, fileSize: 1024 * 145, fileHash: `hash_payin_${i}` },
      { categoryCode: 'SALES', fileName: `${dateStr}_SCM_DAILY_SALES.xlsx`, fileSize: 1024 * 88, fileHash: `hash_sales_${i}` },
      { categoryCode: 'RECEIVABLE', fileName: `${dateStr}_SCM_RECEIVABLE.xlsx`, fileSize: 1024 * 72, fileHash: `hash_receivable_${i}` },
      { categoryCode: 'CREDIT', fileName: `${dateStr}_SCM_CREDIT.xlsx`, fileSize: 1024 * 54, fileHash: `hash_credit_${i}` }
    ];

    // Submissions details based on special cases
    let specialCase = false;
    let issuesToCreate = [];

    if (i === 25) {
      // Case 25: Missing credit report (Completeness 75%, status draft/pending)
      completeness = 75;
      status = 'draft';
      notes = "แนบไฟล์รายงานขายและเงินนำฝากแล้ว ยังรอข้อมูลเครดิตจากฝ่ายขาย";
      fileList.pop(); // Remove credit file
      specialCase = true;
    } 
    else if (i === 26) {
      // Case 26: Pay-in mismatch (Sales Cash = 620,000, Pay-in = 615,000, Diff = 5,000)
      payinAmount = 615000;
      status = 'review_accounting';
      notes = "สลิปเพย์อินยอดไม่ตรงกับเงินสดรับฝาก";
      specialCase = true;
      issuesToCreate.push({
        issueCode: 'PAYIN_AMOUNT_MATCH',
        issueType: 'mismatch',
        title: 'ยอดนำฝากไม่ตรงกับเงินสดรับ',
        description: `ยอดเงินสดที่ควรนำฝากตามรายงานขายคือ 620,000.00 บาท แต่ยอดเงินนำฝากจริงในใบนำฝากคือ 615,000.00 บาท มีส่วนต่างขาดไป 5,000.00 บาท`,
        expectedValue: '620000',
        actualValue: '615000',
        differenceValue: '-5000',
        severity: 'critical',
        riskScore: 75,
        status: 'review_accounting',
        assignedTo: 'accounting'
      });
    }
    else if (i === 27) {
      // Case 27: Credit limit exceeded (Customer credit balance 150k, limit 100k, risk Level: High - status: review_manager)
      creditSales = 150000;
      salesTotal = 900000;
      status = 'review_manager';
      notes = "ตรวจพบบจก.ไทยสากล วงเงินเกินกำหนด";
      specialCase = true;
      issuesToCreate.push({
        issueCode: 'CREDIT_LIMIT_EXCEEDED',
        issueType: 'limit_exceeded',
        title: 'ลูกค้ารับเครดิตเกินวงเงิน',
        description: `ลูกค้า 'บจก.ไทยสากล คอนกรีต' (รหัส: CUST-9021) มียอดซื้อเชื่อ 150,000.00 บาท ส่งผลให้มียอดค้างชำระสะสมรวม 150,000.00 บาท ซึ่งเกินวงเงินอนุมัติสูงสุด 100,000.00 บาท (เกินไป 50,000.00 บาท)`,
        expectedValue: '100000',
        actualValue: '150000',
        differenceValue: '50000',
        severity: 'high',
        riskScore: 65,
        status: 'review_manager',
        assignedTo: 'accounting_manager'
      });
    }
    else if (i === 28) {
      // Case 28: Overdue receivables (Invoice unpaid for 28 days, status: review_accounting)
      status = 'review_accounting';
      notes = "ส่งงานตามปกติ แต่ระบบตรวจพบลูกหนี้เกินกำหนดชำระค้างอยู่";
      specialCase = true;
      issuesToCreate.push({
        issueCode: 'OVERDUE_RECEIVABLE',
        issueType: 'overdue',
        title: 'ลูกหนี้ค้างชำระเกินกำหนด',
        description: `ลูกค้า 'หจก.รุ่งเรืองการค้า' (รหัส: CUST-4032) มียอดค้างชำระตามบิลขายเลขที่ INV-2026-00445 ตั้งแต่วันที่ ${new Date(baseDate.getTime() - 28 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]} เป็นเวลา 28 วัน (มูลค่า 45,000.00 บาท) ยังไม่มีการรับชำระเข้ามา`,
        expectedValue: '0',
        actualValue: '45000',
        differenceValue: '45000',
        severity: 'medium',
        riskScore: 45,
        status: 'review_accounting',
        assignedTo: 'accounting'
      });
    }
    else if (i === 29) {
      // Case 29: Duplicate receipt (Invoice paid twice, status: review_ceo)
      status = 'review_ceo';
      notes = "หัวหน้าบัญชีตรวจสอบคำชี้แจงเรื่องรับชำระซ้ำแล้ว ส่งเสนอ CEO พิจารณาอนุมัติปิดวัน";
      specialCase = true;
      issuesToCreate.push({
        issueCode: 'DUPLICATE_RECEIPT',
        issueType: 'duplicate',
        title: 'พบการรับชำระเงินซ้ำซ้อน',
        description: `ระบบตรวจพบการบันทึกรับชำระเงิน 2 ครั้ง สำหรับบิลเลขที่ INV-2026-00125 ในรายงานชำระเงินของวันเดียวกัน เป็นจำนวนครั้งละ 35,000.00 บาท รวมยอด 70,000.00 บาท ซึ่งควรบันทึกเพียงครั้งเดียว`,
        expectedValue: '35000',
        actualValue: '70000',
        differenceValue: '35000',
        severity: 'high',
        riskScore: 70,
        status: 'review_ceo',
        assignedTo: 'ceo'
      });
    }

    // Insert Submission
    const submission = await prisma.dailySubmission.create({
      data: {
        documentDate: currentSubmissionDate,
        branchCode: 'SCM_HQ',
        companyCode: 'SCM',
        senderName: i % 2 === 0 ? 'สมใจ บัญชีดี' : 'วิภา ใจซื่อ',
        notes: notes,
        status: status,
        completeness: completeness,
        submittedAt: currentSubmissionDate
      }
    });

    // Create Submission Files
    for (const f of fileList) {
      const file = await prisma.submissionFile.create({
        data: {
          submissionId: submission.id,
          categoryCode: f.categoryCode,
          fileName: f.fileName,
          fileSize: f.fileSize,
          fileType: f.fileName.endsWith('.xlsx') ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : (f.fileName.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
          filePath: `/siamclassic/${currentSubmissionDate.getFullYear()}/${String(currentSubmissionDate.getMonth() + 1).padStart(2, '0')}/${String(currentSubmissionDate.getDate()).padStart(2, '0')}/${f.categoryCode.toLowerCase()}/${f.fileName}`,
          fileHash: f.fileHash,
          isSuccess: true
        }
      });

      // Create a Preview record
      await prisma.filePreview.create({
        data: {
          fileId: file.id,
          previewPath: file.filePath,
          previewType: f.categoryCode === 'PAYIN' ? 'pdf' : (f.categoryCode === 'SALES' ? 'excel' : 'excel')
        }
      });
    }

    // Create Issues & Explanations if any
    for (const issue of issuesToCreate) {
      const dbIssue = await prisma.auditIssue.create({
        data: {
          ...issue,
          submissionId: submission.id
        }
      });

      // If it is Case 29, mock the explanation and manager review
      if (i === 29) {
        await prisma.accountingExplanation.create({
          data: {
            issueId: dbIssue.id,
            reason: 'RECEIPT_DUPLICATE',
            explanationText: 'ลูกค้าโอนซ้ำเข้ามาสองครั้งเนื่องจากระบบตัดยอดค้างหน้าแอปช้า ลูกค้าจะขอให้เครดิตยอดนี้เป็นชำระล่วงหน้าบิลรอบถัดไป',
            submittedBy: 'สมใจ บัญชีดี'
          }
        });

        await prisma.managerReview.create({
          data: {
            submissionId: submission.id,
            issueId: dbIssue.id,
            action: 'APPROVE',
            comments: 'ตรวจสอบยอดเงินโอนเข้าสมุดธนาคารแล้ว มีเงินเข้ามาซ้ำจริง 35,000.00 บาท ได้ตั้งบัญชีรับล่วงหน้าไว้แล้ว เห็นสมควรอนุมัติ',
            adjustedRiskScore: 25,
            reviewedBy: 'มานะ หัวหน้าใหญ่'
          }
        });
      }
      // If it is Case 26, mock an explanation that accounting is investigating
      if (i === 26) {
        await prisma.accountingExplanation.create({
          data: {
            issueId: dbIssue.id,
            reason: 'BANK_CLOSED',
            explanationText: 'เงินสดนำส่งยอด 620,000.00 บาท ประกอบด้วยยอด 615,000.00 บาทที่ฝากเข้าสาขาธนาคาร และอีก 5,000.00 บาทเป็นค่าใช้จ่ายเงินสดย่อยที่สาขาจ่ายออกแต่ยังไม่ลงบันทึกในระบบ ACCURA',
            submittedBy: 'สมใจ บัญชีดี'
          }
        });
      }
    }

    // Create Normalized Document
    if (completeness === 100) {
      const normDoc = await prisma.normalizedDocument.create({
        data: {
          submissionId: submission.id,
          source: 'SALES',
          normalizedAt: currentSubmissionDate
        }
      });

      // Create transactional data for dashboard calculations
      await prisma.normalizedTransaction.create({
        data: {
          normalizedDocumentId: normDoc.id,
          transactionDate: currentSubmissionDate,
          documentDate: currentSubmissionDate,
          branch: 'SCM_HQ',
          company: 'SCM',
          paymentType: 'CASH',
          cashAmount: cashSales,
          transferAmount: transferSales,
          creditAmount: creditSales,
          totalAmount: salesTotal,
          note: notes
        }
      });

      // Create matching results
      await prisma.matchingResult.create({
        data: {
          submissionId: submission.id,
          matchType: 'EXACT_REF',
          matchScore: 1.0,
          matchedSource: `รายงานขายประจำวันที่ ${dateStr} - ยอดเงินสด: ${cashSales.toLocaleString()} บาท`,
          matchedTarget: `ใบนำฝากสลิปธนาคาร - ยอดโอนเงิน: ${payinAmount.toLocaleString()} บาท`,
          differenceAmount: payinAmount - cashSales,
          differenceDays: 0,
          manualConfirmed: i !== 26
        }
      });

      // Risk score calculation
      let riskScoreValue = 10;
      let riskLevelValue = 'LOW';
      if (i === 26) { riskScoreValue = 75; riskLevelValue = 'HIGH'; }
      else if (i === 27) { riskScoreValue = 65; riskLevelValue = 'HIGH'; }
      else if (i === 28) { riskScoreValue = 45; riskLevelValue = 'MEDIUM'; }
      else if (i === 29) { riskScoreValue = 70; riskLevelValue = 'HIGH'; }

      const dbRiskScore = await prisma.riskScore.create({
        data: {
          submissionId: submission.id,
          riskScore: riskScoreValue,
          riskLevel: riskLevelValue,
          calculatedAt: currentSubmissionDate
        }
      });

      await prisma.riskFactor.create({
        data: {
          riskScoreId: dbRiskScore.id,
          factorName: i === 26 ? 'Cash Variance Mismatch' : (i === 27 ? 'Credit Limit Over' : 'Standard Check'),
          impactScore: riskScoreValue,
          weight: 1.0
        }
      });
    }

    // Write audit trail
    await prisma.activityLog.create({
      data: {
        userId: 'system_ai',
        userName: 'AI System Auditor',
        userRole: 'system',
        action: 'SUBMISSION_AUDITED',
        entity: 'DailySubmission',
        entityId: submission.id,
        comment: `ระบบได้ทำการสแกนไฟล์ ตรวจสอบกฎทางธุรกิจ และคำนวณความครบถ้วนของชุดงานประจำวันที่ ${dateStr} เรียบร้อยแล้ว. สถานะ: ${status}`
      }
    });

    if (status === 'completed') {
      await prisma.activityLog.create({
        data: {
          userId: 'ceo_01',
          userName: 'วิชัย มั่งคั่ง (CEO)',
          userRole: 'ceo',
          action: 'SUBMISSION_CLOSED',
          entity: 'DailySubmission',
          entityId: submission.id,
          comment: `อนุมัติความถูกต้องและปิดชุดงานบัญชีประจำวันที่ ${dateStr}`
        }
      });
    }
  }

  console.log("Historical Submissions generated.");
  console.log("Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
