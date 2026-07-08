import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const submission = await prisma.dailySubmission.findUnique({
      where: { id },
      include: {
        files: {
          include: {
            filePreviews: true,
            aiExtractions: {
              include: { confidences: true }
            }
          }
        },
        auditIssues: {
          include: {
            explanations: true,
            managerReviews: true,
            ceoReviews: true
          }
        },
        riskScores: {
          include: { factors: true }
        },
        statusHistory: true,
        approvalHistory: true
      }
    });

    if (!submission) {
      return NextResponse.json({ error: 'ไม่พบชุดงานนี้' }, { status: 404 });
    }

    return NextResponse.json(submission);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { status, remarks, userEmail, userName, userRole } = await req.json();

    const submission = await prisma.dailySubmission.findUnique({
      where: { id }
    });

    if (!submission) {
      return NextResponse.json({ error: 'ไม่พบชุดงานนี้' }, { status: 404 });
    }

    const updated = await prisma.dailySubmission.update({
      where: { id },
      data: { status }
    });

    // Record in Status History
    await prisma.statusHistory.create({
      data: {
        submissionId: id,
        oldStatus: submission.status,
        newStatus: status,
        changedBy: userName || 'System',
        remarks: remarks || ''
      }
    });

    // Record in Activity Log
    await prisma.activityLog.create({
      data: {
        userId: userEmail || 'system',
        userName: userName || 'System',
        userRole: userRole || 'system',
        action: 'SUBMISSION_STATUS_UPDATED',
        entity: 'DailySubmission',
        entityId: id,
        comment: `เปลี่ยนสถานะจาก ${submission.status} เป็น ${status}. หมายเหตุ: ${remarks || 'ไม่มี'}`
      }
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
