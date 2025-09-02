import { db } from '../db';
import { tasksTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export const deleteTask = async (id: number): Promise<void> => {
  try {
    // Delete the task record by ID
    await db.delete(tasksTable)
      .where(eq(tasksTable.id, id))
      .execute();
  } catch (error) {
    console.error('Task deletion failed:', error);
    throw error;
  }
};