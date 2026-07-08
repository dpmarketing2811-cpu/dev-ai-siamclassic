import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { seedDatabase } from '@/utils/seeder';

export async function GET(req: NextRequest) {
  try {
    let submissions = await prisma.dailySubmission.findMany({
      orderBy: { documentDate: 'desc' },
      include: {
        files: true,
        auditIssues: true,
        riskScores: true
      }
    });

    if (submissions.length === 0) {
      console.log('[API Submissions] No submissions found in database. Running auto-seeder...');
      await seedDatabase();
      
      // Fetch again after seeding
      submissions = await prisma.dailySubmission.findMany({
        orderBy: { documentDate: 'desc' },
        include: {
          files: true,
          auditIssues: true,
          riskScores: true
        }
      });
    }

    return NextResponse.json(submissions);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentDate, branchCode, companyCode, senderName, notes, files } = body;

    if (!documentDate || !branchCode || !companyCode || !senderName) {
      return NextResponse.json({ error: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }

    // Determine completeness percentage based on uploaded files categories
    const categoriesPresent = new Set<string>();
    if (files && Array.isArray(files)) {
      files.forEach((f: any) => categoriesPresent.add(f.categoryCode));
    }
    const completeness = Math.round((categoriesPresent.size / 4) * 100);

    const docDate = new Date(documentDate);

    // Create the DailySubmission
    const submission = await prisma.dailySubmission.create({
      data: {
        documentDate: docDate,
        branchCode,
        companyCode,
        senderName,
        notes,
        status: completeness === 100 ? 'submitted' : 'draft',
        completeness,
      }
    });

    // Create associated SubmissionFiles
    if (files && Array.isArray(files)) {
      for (const file of files) {
        const fileHash = file.fileHash || `hash_${Date.now()}_${Math.random()}`;
        const ext = file.fileName.split('.').pop() || '';
        const timestamp = docDate.toISOString().split('T')[0];
        
        // Auto renaming based on requirements
        // e.g. 2026-07-08_SCM_PAYIN_001.pdf
        const catCode = file.categoryCode;
        let finalFileName = file.fileName;
        if (catCode === 'PAYIN') {
          finalFileName = `${timestamp}_SCM_PAYIN_001.${ext}`;
        } else if (catCode === 'SALES') {
          finalFileName = `${timestamp}_SCM_DAILY_SALES.${ext}`;
        } else if (catCode === 'RECEIVABLE') {
          finalFileName = `${timestamp}_SCM_RECEIVABLE.${ext}`;
        } else if (catCode === 'CREDIT') {
          finalFileName = `${timestamp}_SCM_CREDIT.${ext}`;
        }

        const dbFile = await prisma.submissionFile.create({
          data: {
            submissionId: submission.id,
            categoryCode: catCode,
            fileName: finalFileName,
            fileSize: file.fileSize || 1024 * 100,
            fileType: file.fileType || 'application/octet-stream',
            filePath: `/siamclassic/${docDate.getFullYear()}/${String(docDate.getMonth() + 1).padStart(2, '0')}/${String(docDate.getDate()).padStart(2, '0')}/${catCode.toLowerCase()}/${finalFileName}`,
            fileHash,
            isSuccess: true
          }
        });

        // Add File Hash
        await prisma.fileHash.create({
          data: {
            fileHash,
            fileId: dbFile.id
          }
        });

        // Add Preview record
        await prisma.filePreview.create({
          data: {
            fileId: dbFile.id,
            previewPath: dbFile.filePath,
            previewType: ext === 'pdf' ? 'pdf' : (['jpg', 'jpeg', 'png'].includes(ext.toLowerCase()) ? 'image' : 'excel')
          }
        });
      }
    }

    // Log the action
    await prisma.activityLog.create({
      data: {
        userId: 'session_user', // Mock value (client updates with user)
        userName: senderName,
        userRole: 'accounting',
        action: 'SUBMISSION_CREATED',
        entity: 'DailySubmission',
        entityId: submission.id,
        comment: `สร้างชุดงานประจำวันที่ ${documentDate} ความครบถ้วน ${completeness}%`
      }
    });

    return NextResponse.json({ success: true, submissionId: submission.id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
