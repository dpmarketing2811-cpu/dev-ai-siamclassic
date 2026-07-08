import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const { submissionId, issueId, action, comments, userName, userEmail } = await req.json();

    if (!submissionId || !issueId || !action) {
      return NextResponse.json({ error: 'ข้อมูลการพิจารณาไม่ครบถ้วน' }, { status: 400 });
    }

    const issue = await prisma.auditIssue.findUnique({
      where: { id: issueId },
      include: { submission: true }
    });

    if (!issue) {
      return NextResponse.json({ error: 'ไม่พบประเด็นการตรวจสอบ' }, { status: 404 });
    }

    // Create CEO review entry
    const review = await prisma.ceoReview.create({
      data: {
        submissionId,
        issueId,
        action,
        comments,
        reviewedBy: userName || 'CEO'
      }
    });

    let nextIssueStatus = 'approved';
    let nextAssignedRole = 'none';

    if (action === 'REJECT') {
      nextIssueStatus = 'review_manager';
      nextAssignedRole = 'accounting_manager';
    }

    // Update Issue state
    await prisma.auditIssue.update({
      where: { id: issueId },
      data: {
        status: nextIssueStatus,
        assignedTo: nextAssignedRole
      }
    });

    // Check all issues in the submission to update submission status
    const allSubmissionIssues = await prisma.auditIssue.findMany({
      where: { submissionId }
    });

    let nextSubmissionStatus = 'completed';
    const hasManagerPending = allSubmissionIssues.some(i => i.status === 'review_manager');
    const hasCeoPending = allSubmissionIssues.some(i => i.status === 'review_ceo');

    if (hasManagerPending) {
      nextSubmissionStatus = 'review_manager';
    } else if (hasCeoPending) {
      nextSubmissionStatus = 'review_ceo';
    } else {
      nextSubmissionStatus = 'completed';
    }

    await prisma.dailySubmission.update({
      where: { id: submissionId },
      data: { status: nextSubmissionStatus }
    });

    // Save in status history
    await prisma.statusHistory.create({
      data: {
        submissionId,
        oldStatus: issue.submission.status,
        newStatus: nextSubmissionStatus,
        changedBy: userName || 'CEO',
        remarks: `CEO ได้ตัดสินใจ (${action}). ความเห็น: ${comments || 'ไม่มี'}`
      }
    });

    // Record activity log
    await prisma.activityLog.create({
      data: {
        userId: userEmail || 'ceo_user',
        userName: userName || 'CEO User',
        userRole: 'ceo',
        action: 'CEO_REVIEW_SUBMITTED',
        entity: 'AuditIssue',
        entityId: issueId,
        comment: `CEO ตัดสินใจบิลผิดปกติ "${issue.title}": ผลลัพธ์=${action}`
      }
    });

    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
