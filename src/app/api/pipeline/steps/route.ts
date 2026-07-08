import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import path from 'path';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const steps = await prisma.aiPipelineStep.findMany({
      orderBy: { stepNumber: 'asc' }
    });
    return NextResponse.json(steps);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { stepCode, isEnabled, status, version, userEmail, userName, userRole } = await req.json();

    const step = await prisma.aiPipelineStep.findUnique({
      where: { stepCode }
    });

    if (!step) {
      return NextResponse.json({ error: 'ไม่พบขั้นตอนที่ระบุ' }, { status: 404 });
    }

    const updatedData: any = {};
    if (isEnabled !== undefined) updatedData.isEnabled = isEnabled;
    if (status !== undefined) updatedData.status = status;
    if (version !== undefined) updatedData.version = version;

    const updatedStep = await prisma.aiPipelineStep.update({
      where: { stepCode },
      data: updatedData
    });

    // Also update corresponding FeatureFlag model
    const flagKey = `AI_PIPELINE_${stepCode}_ENABLED`;
    if (isEnabled !== undefined) {
      await prisma.featureFlag.upsert({
        where: { flagKey },
        update: { isEnabled, updatedBy: userName || 'Developer' },
        create: { flagKey, isEnabled, description: `เปิดใช้ขั้น ${step.stepName}`, updatedBy: userName || 'Developer' }
      });
    }

    // Log this action
    await prisma.activityLog.create({
      data: {
        userId: userEmail || 'dev_admin',
        userName: userName || 'Developer Admin',
        userRole: userRole || 'developer',
        action: 'PIPELINE_STEP_CONFIGURED',
        entity: 'AiPipelineStep',
        entityId: step.id,
        comment: `ปรับแต่งขั้นตอน ${step.stepName} (${stepCode}): เปิดใช้=${isEnabled !== undefined ? isEnabled : step.isEnabled}, สถานะ=${status || step.status}`
      }
    });

    return NextResponse.json(updatedStep);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { action } = await req.json();

    if (action === 'seed') {
      console.log('[API] Triggering database seeding process...');
      
      const seedScriptPath = path.join(process.cwd(), 'prisma', 'seed.js');
      
      await new Promise<void>((resolve, reject) => {
        exec(`node "${seedScriptPath}"`, (error, stdout, stderr) => {
          if (error) {
            console.error(`[Seed Process Error]`, error);
            console.error(stderr);
            reject(error);
          } else {
            console.log(stdout);
            resolve();
          }
        });
      });

      return NextResponse.json({ success: true, message: 'Database reseeded successfully.' });
    }

    return NextResponse.json({ error: 'ไม่พบคำสั่งการประมวลผล' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
