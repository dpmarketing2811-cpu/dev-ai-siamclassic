import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const { submissionId, issueId, action, comments, adjustedRiskScore, userName, userEmail } = await req.json();

    if (!submissionId || !issueId || !action) {
      return NextResponse.json({ error: 'ข้อมูลการตรวจสอบไม่ครบถ้วน' }, { status: 400 });
    }

    const issue = await prisma.auditIssue.findUnique({
      where: { id: issueId },
      include: { submission: true }
    });

    if (!issue) {
      return NextResponse.json({ error: 'ไม่พบประเด็นการตรวจสอบ' }, { status: 404 });
    }

    // Create manager review
    const review = await prisma.managerReview.create({
      data: {
        submissionId,
        issueId,
        action,
        comments,
        adjustedRiskScore: adjustedRiskScore !== undefined ? parseInt(adjustedRiskScore) : null,
        reviewedBy: userName || 'Accounting Manager'
      }
    });

    let nextIssueStatus = 'resolved';
    let nextAssignedRole = 'none';

    if (action === 'APPROVE') {
      // Escalate high severity or critical to CEO
      if (issue.severity === 'critical' || issue.severity === 'high') {
        nextIssueStatus = 'review_ceo';
        nextAssignedRole = 'ceo';
      } else {
        nextIssueStatus = 'approved';
        nextAssignedRole = 'none';
      }
    } else if (action === 'REJECT') {
      // Send back to accounting
      nextIssueStatus = 'review_accounting';
      nextAssignedRole = 'accounting';
    }

    // Update Issue state
    await prisma.auditIssue.update({
      where: { id: issueId },
      data: {
        status: nextIssueStatus,
        assignedTo: nextAssignedRole,
        riskScore: adjustedRiskScore !== undefined ? parseInt(adjustedRiskScore) : issue.riskScore
      }
    });

    // Check all issues in the submission to update submission status
    const allSubmissionIssues = await prisma.auditIssue.findMany({
      where: { submissionId }
    });

    let nextSubmissionStatus = 'completed';
    
    // Determine the overall state
    const hasCeoPending = allSubmissionIssues.some(i => i.status === 'review_ceo');
    const hasAccountingPending = allSubmissionIssues.some(i => i.status === 'review_accounting');

    if (hasAccountingPending) {
      nextSubmissionStatus = 'review_accounting';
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
        changedBy: userName || 'Accounting Manager',
        remarks: `หัวหน้าฝ่ายบัญชีส่งผลตรวจสอบ (${action}). ความเห็น: ${comments || 'ไม่มี'}`
      }
    });

    // Record activity
    await prisma.activityLog.create({
      data: {
        userId: userEmail || 'manager_user',
        userName: userName || 'Manager User',
        userRole: 'accounting_manager',
        action: 'MANAGER_REVIEW_SUBMITTED',
        entity: 'AuditIssue',
        entityId: issueId,
        comment: `รีวิวประเด็น "${issue.title}": ผลลัพธ์=${action}, ปรับคะแนนเสี่ยง=${adjustedRiskScore || 'ไม่ระบุ'}`
      }
    });

    return NextResponse.json({ success: true, review });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
