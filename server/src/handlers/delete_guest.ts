import { db } from '../db';
import { guestsTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export const deleteGuest = async (id: number): Promise<void> => {
  try {
    await db.delete(guestsTable)
      .where(eq(guestsTable.id, id))
      .execute();
  } catch (error) {
    console.error('Guest deletion failed:', error);
    throw error;
  }
};