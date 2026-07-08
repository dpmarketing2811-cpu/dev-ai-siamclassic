import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const { issueId, reason, explanationText, userName, userEmail } = await req.json();

    if (!issueId || !reason || !explanationText) {
      return NextResponse.json({ error: 'ข้อมูลคำชี้แจงไม่ครบถ้วน' }, { status: 400 });
    }

    const issue = await prisma.auditIssue.findUnique({
      where: { id: issueId },
      include: { submission: true }
    });

    if (!issue) {
      return NextResponse.json({ error: 'ไม่พบประเด็นการตรวจสอบ' }, { status: 404 });
    }

    // Create the explanation record
    const explanation = await prisma.accountingExplanation.create({
      data: {
        issueId,
        reason,
        explanationText,
        submittedBy: userName || 'Accounting'
      }
    });

    // Promote issue status to Manager Review
    await prisma.auditIssue.update({
      where: { id: issueId },
      data: {
        status: 'review_manager',
        assignedTo: 'accounting_manager'
      }
    });

    // Update submission status to review_manager if all open issues have been explained
    const openIssues = await prisma.auditIssue.findMany({
      where: {
        submissionId: issue.submissionId,
        status: 'review_accounting'
      }
    });

    if (openIssues.length === 0) {
      await prisma.dailySubmission.update({
        where: { id: issue.submissionId },
        data: { status: 'review_manager' }
      });

      await prisma.statusHistory.create({
        data: {
          submissionId: issue.submissionId,
          oldStatus: issue.submission.status,
          newStatus: 'review_manager',
          changedBy: userName || 'Accounting',
          remarks: 'ฝ่ายบัญชีส่งคำชี้แจงครบถ้วนทุกรายการ ส่งต่อหัวหน้าบัญชี'
        }
      });
    }

    // Log activity
    await prisma.activityLog.create({
      data: {
        userId: userEmail || 'accounting_user',
        userName: userName || 'Accounting User',
        userRole: 'accounting',
        action: 'EXPLANATION_SUBMITTED',
        entity: 'AuditIssue',
        entityId: issueId,
        comment: `ส่งคำชี้แจงข้อคลาดเคลื่อน หัวข้อ: ${issue.title}. เหตุผล: ${reason}`
      }
    });

    return NextResponse.json({ success: true, explanation });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
