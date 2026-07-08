import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { settingKey: 'openai_api_key' }
    });

    return NextResponse.json({
      openaiApiKey: setting && setting.settingValue ? '••••••••••••••••••••' : ''
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { openaiApiKey } = await req.json();

    if (openaiApiKey === '••••••••••••••••••••') {
      // Key hasn't changed, skip update
      return NextResponse.json({ success: true, message: 'No changes made' });
    }

    if (!openaiApiKey || openaiApiKey.trim() === '') {
      // Remove setting or set to empty
      await prisma.systemSetting.upsert({
        where: { settingKey: 'openai_api_key' },
        update: { settingValue: '' },
        create: { settingKey: 'openai_api_key', settingValue: '', description: 'OpenAI API Key for Live Vision OCR' }
      });
      return NextResponse.json({ success: true, message: 'API Key removed' });
    }

    // Save/Update API Key
    await prisma.systemSetting.upsert({
      where: { settingKey: 'openai_api_key' },
      update: { settingValue: openaiApiKey.trim() },
      create: {
        settingKey: 'openai_api_key',
        settingValue: openaiApiKey.trim(),
        description: 'OpenAI API Key for Live Vision OCR'
      }
    });

    return NextResponse.json({ success: true, message: 'API Key updated successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
