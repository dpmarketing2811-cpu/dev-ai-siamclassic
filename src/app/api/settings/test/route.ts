import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { openaiApiKey } = await req.json();

    if (!openaiApiKey || openaiApiKey.trim() === '') {
      return NextResponse.json({ success: false, message: 'กรุณากรอก API Key ก่อนทำการทดสอบ' });
    }

    let keyToTest = openaiApiKey.trim();

    // If it's the masked placeholder, we don't have the actual key here unless we fetch it from DB
    if (keyToTest === '••••••••••••••••••••') {
      const { prisma } = await import('@/lib/prisma');
      const setting = await prisma.systemSetting.findUnique({
        where: { settingKey: 'openai_api_key' }
      });
      if (setting && setting.settingValue) {
        keyToTest = setting.settingValue;
      } else {
        return NextResponse.json({ success: false, message: 'ไม่พบ API Key บันทึกในระบบเพื่อทดสอบ' });
      }
    }

    console.log('[API Settings Test] Testing connection to OpenAI API...');
    
    // Call OpenAI API models endpoint to verify key validity
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${keyToTest}`
      }
    });

    if (response.ok) {
      return NextResponse.json({
        success: true,
        message: 'เชื่อมต่อ OpenAI API สำเร็จ คีย์ของคุณสามารถใช้งานได้ปกติ! ✅'
      });
    } else {
      const status = response.status;
      if (status === 401) {
        return NextResponse.json({
          success: false,
          message: 'การเชื่อมต่อล้มเหลว: คีย์ API ไม่ถูกต้องหรือหมดอายุ (401 Unauthorized) ❌'
        });
      } else if (status === 429) {
        return NextResponse.json({
          success: false,
          message: 'การเชื่อมต่อล้มเหลว: ยอดเงินในบัญชี OpenAI หมดหรือเกินโควต้า (429 Rate Limit) ❌'
        });
      } else {
        const errorText = await response.text();
        return NextResponse.json({
          success: false,
          message: `การเชื่อมต่อล้มเหลว: รหัสสถานะ ${status} - ${errorText} ❌`
        });
      }
    }
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: `เกิดข้อผิดพลาดทางเทคนิค: ${error.message} ❌`
    });
  }
}
