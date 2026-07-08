import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { MockAIService } from '@/services/MockAIService';
import { RuleEngine } from '@/services/RuleEngine';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const { submissionId, userEmail, userName, userRole } = await req.json();

    if (!submissionId) {
      return NextResponse.json({ error: 'กรุณาระบุ Submission ID' }, { status: 400 });
    }

    const submission = await prisma.dailySubmission.findUnique({
      where: { id: submissionId },
      include: { files: true }
    });

    if (!submission) {
      return NextResponse.json({ error: 'ไม่พบชุดงานบัญชีที่ต้องการประมวลผล' }, { status: 404 });
    }

    // Initialize pipeline run record
    const run = await prisma.aiPipelineRun.create({
      data: {
        submissionId,
        status: 'running',
        startedAt: new Date(),
        currentStep: 1
      }
    });

    // Get all steps
    const steps = await prisma.aiPipelineStep.findMany({
      orderBy: { stepNumber: 'asc' }
    });

    // Clear old issues of open states for this run
    await prisma.auditIssue.deleteMany({
      where: { 
        submissionId,
        status: { in: ['open', 'review_accounting', 'review_manager'] }
      }
    });

    let hasErrors = false;
    let errorMsg = null;
    let completedSteps = 0;

    // Execute each step
    for (const step of steps) {
      const startTime = Date.now();
      
      // Update pipeline run state
      await prisma.aiPipelineRun.update({
        where: { id: run.id },
        data: { currentStep: step.stepNumber }
      });

      // Write Log
      await prisma.aiPipelineLog.create({
        data: {
          runId: run.id,
          stepCode: step.stepCode,
          logLevel: 'info',
          message: `เริ่มต้นการทำงานขั้นตอนที่ ${step.stepNumber}: ${step.stepName}`
        }
      });

      // Check Feature Flag
      const flagKey = `AI_PIPELINE_${step.stepCode}_ENABLED`;
      const flag = await prisma.featureFlag.findUnique({ where: { flagKey } });
      const isEnabled = flag ? flag.isEnabled : step.isEnabled;

      if (!isEnabled) {
        await prisma.aiPipelineLog.create({
          data: {
            runId: run.id,
            stepCode: step.stepCode,
            logLevel: 'warn',
            message: `ขั้นตอนถูกปิดใช้งาน (Feature Flag = Disabled) -> ดำเนินการข้าม (Mock Step)`
          }
        });
        continue;
      }

      try {
        // Step logic
        if (step.stepNumber === 1) {
          // STEP 1: Receive files
          if (submission.files.length === 0) {
            throw new Error('ไม่พบไฟล์เอกสารแนบในชุดงาน');
          }
        } 
        else if (step.stepNumber === 2) {
          // STEP 2: File quality / completeness check
          const required = ['PAYIN', 'SALES', 'RECEIVABLE', 'CREDIT'];
          const uploaded = submission.files.map(f => f.categoryCode);
          const missing = required.filter(r => !uploaded.includes(r));
          if (missing.length > 0) {
            await prisma.aiPipelineLog.create({
              data: {
                runId: run.id,
                stepCode: step.stepCode,
                logLevel: 'warn',
                message: `เอกสารไม่ครบถ้วน ขาด: ${missing.join(', ')}`
              }
            });
          }
        } 
        else if (step.stepNumber === 3) {
          // STEP 3: Convert/Parse files
          for (const file of submission.files) {
            await prisma.fileImportLog.create({
              data: {
                fileId: file.id,
                status: 'success',
                message: `ประมวลผลดึงโครงสร้างข้อมูลไฟล์ ${file.fileName} สำเร็จ`,
                rowCount: file.categoryCode === 'SALES' ? 120 : 15,
                columnCount: 8
              }
            });
          }
        } 
        else if (step.stepNumber === 4) {
          // STEP 4: AI Slip / Note reading
          const payinFile = submission.files.find(f => f.categoryCode === 'PAYIN');
          if (payinFile) {
            const aiMode = process.env.MOCK_AI_CONFIDENCE_MODE || 'success';
            const extraction = await MockAIService.extractDocument(payinFile.id, aiMode);
            
            const dbExt = await prisma.aiExtraction.create({
              data: {
                fileId: payinFile.id,
                dataJson: JSON.stringify(extraction)
              }
            });

            await prisma.aiConfidenceScore.create({
              data: {
                extractionId: dbExt.id,
                field: 'amount',
                confidence: extraction.confidence
              }
            });
          }
        } 
        else if (step.stepNumber === 5) {
          // STEP 5: Standardizing Canonical data
          await MockAIService.normalizeData(submission.id);
        } 
        else if (step.stepNumber === 6) {
          // STEP 6: Data matching
          await MockAIService.matchTransactions(submission.id);
        } 
        else if (step.stepNumber === 7) {
          // STEP 7: Rule engine execution
          await RuleEngine.executeAndSave(submission.id);
        } 
        else if (step.stepNumber === 8) {
          // STEP 8: Anomaly detection
          // Already integrated in RuleEngine execution for this prototype
        } 
        else if (step.stepNumber === 9) {
          // STEP 9: Risk Scoring
          // Already performed during reconciliation & issues generation
        }

        // Calculate step performance
        const duration = Date.now() - startTime;
        
        // Update Step Statistics
        const currentAvg = step.averageProcessingTime;
        const currentSuccess = step.successCount;
        const nextAvg = currentSuccess === 0 ? duration : (currentAvg * currentSuccess + duration) / (currentSuccess + 1);

        await prisma.aiPipelineStep.update({
          where: { stepCode: step.stepCode },
          data: {
            lastRunAt: new Date(),
            lastSuccessAt: new Date(),
            successCount: { increment: 1 },
            averageProcessingTime: nextAvg
          }
        });

        await prisma.aiPipelineLog.create({
          data: {
            runId: run.id,
            stepCode: step.stepCode,
            logLevel: 'info',
            message: `ขั้นตอนที่ ${step.stepNumber} ทำงานสำเร็จ ใช้เวลา ${duration} ms`
          }
        });

        completedSteps++;
      } catch (err: any) {
        hasErrors = true;
        errorMsg = err.message || 'เกิดข้อผิดพลาดในการประมวลผล';
        
        await prisma.aiPipelineStep.update({
          where: { stepCode: step.stepCode },
          data: {
            lastRunAt: new Date(),
            lastErrorAt: new Date(),
            errorCount: { increment: 1 }
          }
        });

        await prisma.aiPipelineLog.create({
          data: {
            runId: run.id,
            stepCode: step.stepCode,
            logLevel: 'error',
            message: `ข้อผิดพลาดในขั้นตอนที่ ${step.stepNumber}: ${errorMsg}`
          }
        });

        // Fail-safe logic: Skip step errors if retry works or if we are not forcing block
        // For local prototype, we log but continue to not crash the entire app flow.
        console.error(`Step ${step.stepCode} failed: ${errorMsg}`);
      }
    }

    // Evaluate final submission state
    let finalStatus = 'completed';
    const issues = await prisma.auditIssue.findMany({
      where: { submissionId }
    });

    if (issues.length > 0) {
      const hasCritical = issues.some(i => i.severity === 'critical');
      const hasHigh = issues.some(i => i.severity === 'high');
      if (hasCritical) {
        finalStatus = 'review_manager'; // Escalate to manager
      } else if (hasHigh) {
        finalStatus = 'review_accounting'; // Needs accounting explanations
      } else {
        finalStatus = 'review_accounting';
      }
    }

    await prisma.dailySubmission.update({
      where: { id: submissionId },
      data: { status: finalStatus }
    });

    // Update Status History
    await prisma.statusHistory.create({
      data: {
        submissionId,
        oldStatus: submission.status,
        newStatus: finalStatus,
        changedBy: 'AI Pipeline Engine',
        remarks: `ระบบประมวลผล Pipeline เสร็จสิ้น ตรวจพบปัญหา ${issues.length} รายการ`
      }
    });

    // Update Pipeline Run result
    const runStatus = hasErrors ? 'failed' : 'completed';
    await prisma.aiPipelineRun.update({
      where: { id: run.id },
      data: {
        status: runStatus,
        completedAt: new Date(),
        errorMessage: errorMsg
      }
    });

    // Log the entire execution in Audit log
    await prisma.activityLog.create({
      data: {
        userId: userEmail || 'system',
        userName: userName || 'AI Pipeline',
        userRole: userRole || 'system',
        action: 'PIPELINE_RUN_COMPLETED',
        entity: 'DailySubmission',
        entityId: submissionId,
        comment: `รัน Pipeline สำเร็จ. ตรวจพบความเสี่ยงและปรับสถานะเป็น ${finalStatus}`
      }
    });

    return NextResponse.json({
      success: !hasErrors,
      runId: run.id,
      finalStatus,
      issueCount: issues.length
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
