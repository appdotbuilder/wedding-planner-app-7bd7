import { db } from '../db';
import { expensesTable, vendorsTable } from '../db/schema';
import { type CreateExpenseInput, type Expense } from '../schema';
import { eq } from 'drizzle-orm';

export const createExpense = async (input: CreateExpenseInput): Promise<Expense> => {
  try {
    // If vendor_id is provided, verify the vendor exists
    if (input.vendor_id !== null && input.vendor_id !== undefined) {
      const vendorExists = await db.select()
        .from(vendorsTable)
        .where(eq(vendorsTable.id, input.vendor_id))
        .execute();
      
      if (vendorExists.length === 0) {
        throw new Error(`Vendor with id ${input.vendor_id} does not exist`);
      }
    }

    // Insert expense record
    const result = await db.insert(expensesTable)
      .values({
        category: input.category,
        description: input.description,
        budgeted_amount: input.budgeted_amount.toString(), // Convert number to string for numeric column
        actual_amount: input.actual_amount?.toString() || null, // Convert number to string for numeric column
        vendor_id: input.vendor_id!,
        due_date: input.due_date,
        paid_date: input.paid_date,
        notes: input.notes
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const expense = result[0];
    return {
      ...expense,
      budgeted_amount: parseFloat(expense.budgeted_amount), // Convert string back to number
      actual_amount: expense.actual_amount ? parseFloat(expense.actual_amount) : null // Convert string back to number
    };
  } catch (error) {
    console.error('Expense creation failed:', error);
    throw error;
  }
};