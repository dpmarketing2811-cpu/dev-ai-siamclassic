import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'ไม่พบบัญชีผู้ใช้นี้ในระบบ' }, { status: 404 });
    }

    const sessionData = {
      id: user.id,
      email: user.email,
      name: user.name,
      roleId: user.roleId,
      roleName: user.role.name
    };

    const response = NextResponse.json({ success: true, user: sessionData });
    
    // Set HTTP-only cookie for session persistence (lasts 1 day)
    response.cookies.set('siamclassic_session', JSON.stringify(sessionData), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/'
    });

    // Log the login activity
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        userRole: user.roleId,
        action: 'USER_LOGIN',
        entity: 'User',
        entityId: user.id,
        comment: `เข้าสู่ระบบด้วยสิทธิ์ ${user.role.name}`
      }
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}
