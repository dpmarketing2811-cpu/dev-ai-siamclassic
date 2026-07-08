import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { seedDatabase } from '@/utils/seeder';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dashboardType = searchParams.get('type') || 'ceo'; // ceo, developer, accounting

    // Auto-seed if database is empty
    const submissionCount = await prisma.dailySubmission.count();
    if (submissionCount === 0) {
      console.log('[API Dashboard] Empty database detected. Seeding mockup data...');
      await seedDatabase();
    }

    if (dashboardType === 'ceo') {
      // 1. Core Financial Calculations (aggregate last 30 days)
      const submissions = await prisma.dailySubmission.findMany({
        where: { completeness: 100 },
        include: { riskScores: true, auditIssues: true }
      });

      // Calculate totals
      let totalSales = 0;
      let totalCash = 0;
      let totalTransfer = 0;
      let totalCredit = 0;
      let riskCritical = 0;
      let riskHigh = 0;
      let riskMedium = 0;
      let riskLow = 0;

      // Seed totals
      submissions.forEach(sub => {
        // Mock calculations based on case studies
        let sales = 850000;
        let cash = 620000;
        let transfer = 130000;
        let credit = 100000;

        if (sub.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
          // Case 26
        } else if (sub.notes?.includes('วงเงินเกินกำหนด')) {
          credit = 150000;
          sales = 900000;
        }

        totalSales += sales;
        totalCash += cash;
        totalTransfer += transfer;
        totalCredit += credit;

        // Risk distribution
        const rs = sub.riskScores[0];
        if (rs) {
          if (rs.riskLevel === 'CRITICAL') riskCritical++;
          else if (rs.riskLevel === 'HIGH') riskHigh++;
          else if (rs.riskLevel === 'MEDIUM') riskMedium++;
          else riskLow++;
        }
      });

      // Pending items count
      const pendingSubmissions = await prisma.dailySubmission.findMany({
        where: { status: { not: 'completed' } }
      });

      // Sales Trend Data (last 10 submissions)
      const trendData = submissions.slice(0, 10).reverse().map((sub, idx) => {
        const dateStr = sub.documentDate.toISOString().split('T')[0];
        let sales = 850000;
        let payin = 620000;
        if (sub.notes?.includes('ยอดไม่ตรงกับเงินสด')) {
          payin = 615000;
        } else if (sub.notes?.includes('วงเงินเกินกำหนด')) {
          sales = 900000;
        }

        return {
          date: dateStr.substring(5), // MM-DD
          sales: sales / 1000, // in thousands
          payin: payin / 1000,
          transfer: 130000 / 1000,
          credit: (sub.notes?.includes('วงเงินเกินกำหนด') ? 150000 : 100000) / 1000
        };
      });

      return NextResponse.json({
        financials: {
          totalSales,
          totalCash,
          totalTransfer,
          totalCredit,
          avgSalesPerDay: Math.round(totalSales / (submissions.length || 1)),
          totalPayin: totalCash // In standard days payin matches cash
        },
        workflow: {
          pendingCount: pendingSubmissions.length,
          highRiskCount: riskHigh + riskCritical,
          completedCount: submissions.length - pendingSubmissions.length,
          aiFilteringRate: 88.5 // percentage of transactions automatically approved
        },
        riskDistribution: [
          { name: 'ต่ำ', value: riskLow, color: '#2E7D4F' },
          { name: 'ปานกลาง', value: riskMedium, color: '#D98B24' },
          { name: 'สูง', value: riskHigh, color: '#C84C3A' },
          { name: 'วิกฤต', value: riskCritical, color: '#3F281E' }
        ],
        trend: trendData
      });
    }

    if (dashboardType === 'developer') {
      // 2. Developer / Technical metrics
      const steps = await prisma.aiPipelineStep.findMany();
      const filesCount = await prisma.submissionFile.count();
      const importLogs = await prisma.fileImportLog.count();
      const errorLogs = await prisma.errorLog.findMany({
        take: 10,
        orderBy: { timestamp: 'desc' }
      });

      // Calculate average speed
      let totalSpeed = 0;
      let activeCount = 0;
      steps.forEach(s => {
        if (s.averageProcessingTime > 0) {
          totalSpeed += s.averageProcessingTime;
          activeCount++;
        }
      });
      const avgPipelineTime = activeCount > 0 ? Math.round(totalSpeed) : 1250;

      // Mock rule execution statistics
      const ruleStats = {
        totalRulesRun: 420,
        passRate: 94.2,
        failedCount: 24,
        aiConfidenceScore: 92.4,
        mockAiCallsCount: 154,
        mockAiCostEstimated: 154 * 0.05 // $0.05 per API call
      };

      return NextResponse.json({
        steps,
        systemStats: {
          filesCount,
          importLogsCount: importLogs,
          avgPipelineTime,
          errorCount: errorLogs.length,
          queueSize: 0,
          pipelineStatus: 'online'
        },
        ruleStats,
        errorLogs
      });
    }

    return NextResponse.json({ error: 'ไม่พบคอนเทนต์แดชบอร์ดที่ระบุ' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
