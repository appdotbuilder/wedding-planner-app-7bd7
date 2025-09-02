import { db } from '../db';
import { expensesTable } from '../db/schema';
import { type UpdateExpenseInput, type Expense } from '../schema';
import { eq } from 'drizzle-orm';

export const updateExpense = async (input: UpdateExpenseInput): Promise<Expense> => {
  try {
    // Build the update object with only provided fields, using proper typing
    const updateData: Partial<typeof expensesTable.$inferInsert> = {};
    
    if (input.category !== undefined) {
      updateData.category = input.category;
    }
    
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    
    if (input.budgeted_amount !== undefined) {
      updateData.budgeted_amount = input.budgeted_amount.toString();
    }
    
    if (input.actual_amount !== undefined) {
      updateData.actual_amount = input.actual_amount !== null ? input.actual_amount.toString() : null;
    }
    
    if (input.vendor_id !== undefined) {
      updateData.vendor_id = input.vendor_id || undefined;
    }
    
    if (input.due_date !== undefined) {
      updateData.due_date = input.due_date;
    }
    
    if (input.paid_date !== undefined) {
      updateData.paid_date = input.paid_date;
    }
    
    if (input.notes !== undefined) {
      updateData.notes = input.notes;
    }

    // Update the expense record
    const result = await db.update(expensesTable)
      .set(updateData)
      .where(eq(expensesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Expense with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const expense = result[0];
    return {
      ...expense,
      budgeted_amount: parseFloat(expense.budgeted_amount),
      actual_amount: expense.actual_amount ? parseFloat(expense.actual_amount) : null
    };
  } catch (error) {
    console.error('Expense update failed:', error);
    throw error;
  }
};