import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const category = formData.get('category') as string || 'other';
    const docDateStr = formData.get('date') as string || new Date().toISOString().split('T')[0];

    if (!file) {
      return NextResponse.json({ error: 'กรุณาอัปโหลดไฟล์' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Calculate SHA-256 Hash of the file buffer for duplicate check
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Setup Storage Path
    const dateObj = new Date(docDateStr);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const date = String(dateObj.getDate()).padStart(2, '0');

    // Target folder structure inside local public directory for dev server preview access
    // e.g. public/uploads/siamclassic/2026/07/08/payin/
    const uploadDir = path.join(
      process.cwd(), 
      'public', 
      'uploads', 
      'siamclassic', 
      String(year), 
      month, 
      date, 
      category.toLowerCase()
    );

    // File Extension & Custom automatic naming
    const originalExt = file.name.split('.').pop() || '';
    let finalFileName = file.name;
    const count = 1; // Mock count, can be dynamically incremented

    if (category === 'PAYIN') {
      finalFileName = `${docDateStr}_SCM_PAYIN_00${count}.${originalExt}`;
    } else if (category === 'SALES') {
      finalFileName = `${docDateStr}_SCM_DAILY_SALES.${originalExt}`;
    } else if (category === 'RECEIVABLE') {
      finalFileName = `${docDateStr}_SCM_RECEIVABLE.${originalExt}`;
    } else if (category === 'CREDIT') {
      finalFileName = `${docDateStr}_SCM_CREDIT.${originalExt}`;
    }

    // Web-accessible preview path
    let previewUrl = `/uploads/siamclassic/${year}/${month}/${date}/${category.toLowerCase()}/${finalFileName}`;

    try {
      // Create folder structure if it doesn't exist
      await fs.mkdir(uploadDir, { recursive: true });
      
      const finalFilePath = path.join(uploadDir, finalFileName);
      
      // Save to Disk
      await fs.writeFile(finalFilePath, buffer);
    } catch (writeError) {
      console.warn('[Upload Route] Read-only filesystem detected on Serverless environment. Falling back to base64 data URL for preview.', writeError);
      const base64Data = buffer.toString('base64');
      previewUrl = `data:${file.type};base64,${base64Data}`;
    }

    return NextResponse.json({
      success: true,
      fileName: finalFileName,
      fileSize: file.size,
      fileType: file.type,
      fileHash: hash,
      filePath: previewUrl, // relative path for public serving
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
