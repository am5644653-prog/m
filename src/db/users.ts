import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { securityReports, users } from './schema.ts';

export interface NewSecurityReportInput {
  gate: string;
  category: string;
  title: string;
  content: string;
  recordDate: string;
}

export async function getOrCreateUser(uid: string, email: string, displayName = '') {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, displayName })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getSecurityReportsForUid(uid: string) {
  try {
    return await db
      .select({
        id: securityReports.id,
        gate: securityReports.gate,
        category: securityReports.category,
        title: securityReports.title,
        content: securityReports.content,
        recordDate: securityReports.recordDate,
        createdAt: securityReports.createdAt,
      })
      .from(securityReports)
      .innerJoin(users, eq(securityReports.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(securityReports.createdAt))
      .limit(200);
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createSecurityReportForUid(
  uid: string,
  email: string,
  displayName: string,
  input: NewSecurityReportInput,
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const [created] = await db
      .insert(securityReports)
      .values({
        userId: user.id,
        gate: input.gate,
        category: input.category,
        title: input.title,
        content: input.content,
        recordDate: input.recordDate,
      })
      .returning({
        id: securityReports.id,
        gate: securityReports.gate,
        category: securityReports.category,
        title: securityReports.title,
        content: securityReports.content,
        recordDate: securityReports.recordDate,
        createdAt: securityReports.createdAt,
      });
    return created;
  } catch (error) {
    console.error('Database insert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
