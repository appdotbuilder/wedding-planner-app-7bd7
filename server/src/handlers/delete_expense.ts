import { db } from '../db';
import { expensesTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export const deleteExpense = async (id: number): Promise<void> => {
  try {
    // Delete the expense record by ID
    const result = await db.delete(expensesTable)
      .where(eq(expensesTable.id, id))
      .execute();

    // The function completes successfully regardless of whether
    // a record was found and deleted (graceful handling)
  } catch (error) {
    console.error('Expense deletion failed:', error);
    throw error;
  }
};