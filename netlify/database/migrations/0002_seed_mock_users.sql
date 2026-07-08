INSERT INTO "Role" ("id", "name", "description", "createdAt", "updatedAt")
VALUES
  ('accounting', 'ฝ่ายบัญชี', 'ส่งไฟล์ประจำวัน ชี้แจงรายการผิดปกติ แนบหลักฐานเพิ่มเติม', NOW(), NOW()),
  ('accounting_manager', 'หัวหน้าฝ่ายบัญชี', 'อนุมัติ/ส่งกลับงาน ตรวจคำชี้แจง ปรับความเสี่ยง ตั้งค่ากฎ', NOW(), NOW()),
  ('ceo', 'CEO', 'ดู Dashboard ภาพรวม อนุมัติ/ส่งกลับงาน ปิดงานประจำวัน ติดตามความคืบหน้า AI', NOW(), NOW()),
  ('developer', 'Developer / Admin', 'ดูแลระบบทั้งหมด จัดการ Feature Flags ตั้งค่า Mock AI และประมวลผล Pipeline', NOW(), NOW())
ON CONFLICT ("id") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "updatedAt" = NOW();

INSERT INTO "User" ("id", "email", "passwordHash", "name", "roleId", "createdAt", "updatedAt")
VALUES
  ('mock-accounting', 'accounting@siamclassic.local', 'mock_password_hash', 'สมใจ บัญชีดี', 'accounting', NOW(), NOW()),
  ('mock-manager', 'manager@siamclassic.local', 'mock_password_hash', 'มานะ หัวหน้าใหญ่', 'accounting_manager', NOW(), NOW()),
  ('mock-ceo', 'ceo@siamclassic.local', 'mock_password_hash', 'วิชัย มั่งคั่ง (CEO)', 'ceo', NOW(), NOW()),
  ('mock-developer', 'developer@siamclassic.local', 'mock_password_hash', 'สมศักดิ์ พัฒนาระบบ', 'developer', NOW(), NOW())
ON CONFLICT ("email") DO UPDATE SET
  "name" = EXCLUDED."name",
  "roleId" = EXCLUDED."roleId",
  "updatedAt" = NOW();
