import { db } from '../db';
import { expensesTable, vendorsTable } from '../db/schema';
import { type Expense, type ExpenseQuery } from '../schema';
import { eq, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

export const getExpenses = async (query?: ExpenseQuery): Promise<Expense[]> => {
  try {
    const baseQuery = db.select().from(expensesTable);

    const results = query?.category 
      ? await baseQuery.where(eq(expensesTable.category, query.category)).execute()
      : await baseQuery.execute();

    // Convert numeric fields back to numbers
    return results.map(expense => ({
      ...expense,
      budgeted_amount: parseFloat(expense.budgeted_amount),
      actual_amount: expense.actual_amount ? parseFloat(expense.actual_amount) : null
    }));
  } catch (error) {
    console.error('Get expenses failed:', error);
    throw error;
  }
};

export const getExpenseById = async (id: number): Promise<Expense | null> => {
  try {
    const results = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const expense = results[0];
    return {
      ...expense,
      budgeted_amount: parseFloat(expense.budgeted_amount),
      actual_amount: expense.actual_amount ? parseFloat(expense.actual_amount) : null
    };
  } catch (error) {
    console.error('Get expense by ID failed:', error);
    throw error;
  }
};

export const getBudgetSummary = async (): Promise<{
  totalBudgeted: number;
  totalActual: number;
  totalRemaining: number;
  categoryBreakdown: Array<{
    category: string;
    budgeted: number;
    actual: number;
    remaining: number;
  }>;
}> => {
  try {
    // Get aggregated data by category
    const categoryResults = await db.select({
      category: expensesTable.category,
      totalBudgeted: sql<string>`SUM(${expensesTable.budgeted_amount})`,
      totalActual: sql<string>`SUM(COALESCE(${expensesTable.actual_amount}, 0))`
    })
    .from(expensesTable)
    .groupBy(expensesTable.category)
    .execute();

    // Calculate category breakdown
    const categoryBreakdown = categoryResults.map(result => {
      const budgeted = parseFloat(result.totalBudgeted);
      const actual = parseFloat(result.totalActual);
      return {
        category: result.category,
        budgeted,
        actual,
        remaining: budgeted - actual
      };
    });

    // Calculate totals
    const totalBudgeted = categoryBreakdown.reduce((sum, cat) => sum + cat.budgeted, 0);
    const totalActual = categoryBreakdown.reduce((sum, cat) => sum + cat.actual, 0);
    const totalRemaining = totalBudgeted - totalActual;

    return {
      totalBudgeted,
      totalActual,
      totalRemaining,
      categoryBreakdown
    };
  } catch (error) {
    console.error('Get budget summary failed:', error);
    throw error;
  }
};