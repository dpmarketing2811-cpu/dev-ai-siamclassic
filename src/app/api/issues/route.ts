import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const submissionId = searchParams.get('submissionId');

    const filter: any = {};
    if (status) filter.status = status;
    if (submissionId) filter.submissionId = submissionId;

    const issues = await prisma.auditIssue.findMany({
      where: filter,
      include: {
        submission: true,
        explanations: true,
        managerReviews: true,
        ceoReviews: true
      },
      orderBy: [
        { riskScore: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    return NextResponse.json(issues);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
