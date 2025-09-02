import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { expensesTable, vendorsTable } from '../db/schema';
import { type CreateExpenseInput, type ExpenseQuery } from '../schema';
import { getExpenses, getExpenseById, getBudgetSummary } from '../handlers/get_expenses';
import { eq } from 'drizzle-orm';

// Test data - will be filled with actual vendor IDs in tests
let testVendorId: number;

describe('getExpenses', () => {
  beforeEach(async () => {
    await createDB();
    // Create a test vendor for the foreign key constraint
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'venue',
        contact_person: 'John Doe',
        email: 'john@vendor.com',
        phone: '123-456-7890'
      })
      .returning()
      .execute();
    testVendorId = vendor[0].id;
  });
  afterEach(resetDB);

  it('should get all expenses when no filter provided', async () => {
    // Create test expenses
    await db.insert(expensesTable)
      .values([
        {
          category: 'venue',
          description: 'Wedding venue rental',
          budgeted_amount: '5000.00',
          actual_amount: '4800.00',
          vendor_id: testVendorId,
          due_date: new Date('2024-06-01'),
          paid_date: new Date('2024-05-15'),
          notes: 'Paid early discount applied'
        },
        {
          category: 'catering',
          description: 'Wedding dinner for 100 guests',
          budgeted_amount: '3500.00',
          actual_amount: null,
          vendor_id: testVendorId,
          due_date: new Date('2024-07-01'),
          paid_date: null,
          notes: 'Still negotiating final menu'
        }
      ])
      .execute();

    const results = await getExpenses();

    expect(results).toHaveLength(2);
    expect(results[0].category).toBe('venue');
    expect(results[0].budgeted_amount).toBe(5000.00);
    expect(results[0].actual_amount).toBe(4800.00);
    expect(typeof results[0].budgeted_amount).toBe('number');
    expect(typeof results[0].actual_amount).toBe('number');
    
    expect(results[1].category).toBe('catering');
    expect(results[1].budgeted_amount).toBe(3500.00);
    expect(results[1].actual_amount).toBeNull();
  });

  it('should filter expenses by category', async () => {
    // Create test expenses
    await db.insert(expensesTable)
      .values([
        {
          category: 'venue',
          description: 'Wedding venue rental',
          budgeted_amount: '5000.00',
          actual_amount: '4800.00',
          vendor_id: testVendorId,
          due_date: new Date('2024-06-01'),
          paid_date: new Date('2024-05-15'),
          notes: 'Paid early discount applied'
        },
        {
          category: 'catering',
          description: 'Wedding dinner for 100 guests',
          budgeted_amount: '3500.00',
          actual_amount: null,
          vendor_id: testVendorId,
          due_date: new Date('2024-07-01'),
          paid_date: null,
          notes: 'Still negotiating final menu'
        },
        {
          category: 'venue',
          description: 'Additional venue decorations',
          budgeted_amount: '800.00',
          actual_amount: '750.00',
          vendor_id: testVendorId,
          due_date: null,
          paid_date: new Date('2024-05-20'),
          notes: null
        }
      ])
      .execute();

    const query: ExpenseQuery = { category: 'venue' };
    const results = await getExpenses(query);

    expect(results).toHaveLength(2);
    results.forEach(expense => {
      expect(expense.category).toBe('venue');
    });

    // Verify numeric conversion
    expect(typeof results[0].budgeted_amount).toBe('number');
    expect(typeof results[0].actual_amount).toBe('number');
    expect(typeof results[1].budgeted_amount).toBe('number');
    expect(typeof results[1].actual_amount).toBe('number');
  });

  it('should return empty array when no expenses match filter', async () => {
    await db.insert(expensesTable)
      .values({
        category: 'venue',
        description: 'Wedding venue rental',
        budgeted_amount: '5000.00',
        actual_amount: '4800.00',
        vendor_id: testVendorId,
        due_date: new Date('2024-06-01'),
        paid_date: new Date('2024-05-15'),
        notes: 'Paid early discount applied'
      })
      .execute();

    const query: ExpenseQuery = { category: 'photography' };
    const results = await getExpenses(query);

    expect(results).toHaveLength(0);
  });

  it('should return empty array when no expenses exist', async () => {
    const results = await getExpenses();
    expect(results).toHaveLength(0);
  });
});

describe('getExpenseById', () => {
  beforeEach(async () => {
    await createDB();
    // Create a test vendor for the foreign key constraint
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'venue',
        contact_person: 'John Doe',
        email: 'john@vendor.com',
        phone: '123-456-7890'
      })
      .returning()
      .execute();
    testVendorId = vendor[0].id;
  });
  afterEach(resetDB);

  it('should get expense by ID', async () => {
    const inserted = await db.insert(expensesTable)
      .values({
        category: 'venue',
        description: 'Wedding venue rental',
        budgeted_amount: '5000.00',
        actual_amount: '4800.00',
        vendor_id: testVendorId,
        due_date: new Date('2024-06-01'),
        paid_date: new Date('2024-05-15'),
        notes: 'Paid early discount applied'
      })
      .returning()
      .execute();

    const expense = inserted[0];
    const result = await getExpenseById(expense.id);

    expect(result).toBeDefined();
    expect(result!.id).toBe(expense.id);
    expect(result!.category).toBe('venue');
    expect(result!.description).toBe('Wedding venue rental');
    expect(result!.budgeted_amount).toBe(5000.00);
    expect(result!.actual_amount).toBe(4800.00);
    expect(typeof result!.budgeted_amount).toBe('number');
    expect(typeof result!.actual_amount).toBe('number');
  });

  it('should return null when expense does not exist', async () => {
    const result = await getExpenseById(999);
    expect(result).toBeNull();
  });

  it('should handle expense with null actual_amount', async () => {
    const inserted = await db.insert(expensesTable)
      .values({
        category: 'catering',
        description: 'Wedding dinner for 100 guests',
        budgeted_amount: '3500.00',
        actual_amount: null,
        vendor_id: testVendorId,
        due_date: new Date('2024-07-01'),
        paid_date: null,
        notes: 'Still negotiating final menu'
      })
      .returning()
      .execute();

    const expense = inserted[0];
    const result = await getExpenseById(expense.id);

    expect(result).toBeDefined();
    expect(result!.budgeted_amount).toBe(3500.00);
    expect(result!.actual_amount).toBeNull();
    expect(typeof result!.budgeted_amount).toBe('number');
  });
});

describe('getBudgetSummary', () => {
  beforeEach(async () => {
    await createDB();
    // Create a test vendor for the foreign key constraint
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'venue',
        contact_person: 'John Doe',
        email: 'john@vendor.com',
        phone: '123-456-7890'
      })
      .returning()
      .execute();
    testVendorId = vendor[0].id;
  });
  afterEach(resetDB);

  it('should calculate budget summary correctly', async () => {
    // Create test expenses across different categories
    await db.insert(expensesTable)
      .values([
        {
          category: 'venue',
          description: 'Wedding venue rental',
          budgeted_amount: '5000.00',
          actual_amount: '4800.00',
          vendor_id: testVendorId,
          due_date: new Date('2024-06-01'),
          paid_date: new Date('2024-05-15'),
          notes: 'Paid early discount applied'
        },
        {
          category: 'catering',
          description: 'Wedding dinner for 100 guests',
          budgeted_amount: '3500.00',
          actual_amount: null,
          vendor_id: testVendorId,
          due_date: new Date('2024-07-01'),
          paid_date: null,
          notes: 'Still negotiating final menu'
        },
        {
          category: 'venue',
          description: 'Additional venue decorations',
          budgeted_amount: '800.00',
          actual_amount: '750.00',
          vendor_id: testVendorId,
          due_date: null,
          paid_date: new Date('2024-05-20'),
          notes: null
        }
      ])
      .execute();

    const summary = await getBudgetSummary();

    // Check totals
    expect(summary.totalBudgeted).toBe(9300.00); // 5000 + 3500 + 800
    expect(summary.totalActual).toBe(5550.00); // 4800 + 0 + 750
    expect(summary.totalRemaining).toBe(3750.00); // 9300 - 5550

    // Check category breakdown
    expect(summary.categoryBreakdown).toHaveLength(2);

    const venueCategory = summary.categoryBreakdown.find(cat => cat.category === 'venue');
    expect(venueCategory).toBeDefined();
    expect(venueCategory!.budgeted).toBe(5800.00); // 5000 + 800
    expect(venueCategory!.actual).toBe(5550.00); // 4800 + 750
    expect(venueCategory!.remaining).toBe(250.00); // 5800 - 5550

    const cateringCategory = summary.categoryBreakdown.find(cat => cat.category === 'catering');
    expect(cateringCategory).toBeDefined();
    expect(cateringCategory!.budgeted).toBe(3500.00);
    expect(cateringCategory!.actual).toBe(0.00);
    expect(cateringCategory!.remaining).toBe(3500.00);
  });

  it('should return empty summary when no expenses exist', async () => {
    const summary = await getBudgetSummary();

    expect(summary.totalBudgeted).toBe(0);
    expect(summary.totalActual).toBe(0);
    expect(summary.totalRemaining).toBe(0);
    expect(summary.categoryBreakdown).toHaveLength(0);
  });

  it('should handle expenses with only budgeted amounts', async () => {
    await db.insert(expensesTable)
      .values({
        category: 'flowers',
        description: 'Wedding bouquet',
        budgeted_amount: '500.00',
        actual_amount: null,
        vendor_id: testVendorId,
        due_date: null,
        paid_date: null,
        notes: null
      })
      .execute();

    const summary = await getBudgetSummary();

    expect(summary.totalBudgeted).toBe(500.00);
    expect(summary.totalActual).toBe(0.00);
    expect(summary.totalRemaining).toBe(500.00);
    expect(summary.categoryBreakdown).toHaveLength(1);
    expect(summary.categoryBreakdown[0].category).toBe('flowers');
    expect(summary.categoryBreakdown[0].budgeted).toBe(500.00);
    expect(summary.categoryBreakdown[0].actual).toBe(0.00);
    expect(summary.categoryBreakdown[0].remaining).toBe(500.00);
  });

  it('should handle expenses with vendor relationships', async () => {
    // Create expense linked to existing vendor
    await db.insert(expensesTable)
      .values({
        category: 'venue',
        description: 'Venue payment',
        budgeted_amount: '2000.00',
        actual_amount: '2000.00',
        vendor_id: testVendorId,
        due_date: null,
        paid_date: new Date(),
        notes: 'Paid to vendor'
      })
      .execute();

    const summary = await getBudgetSummary();

    expect(summary.totalBudgeted).toBe(2000.00);
    expect(summary.totalActual).toBe(2000.00);
    expect(summary.totalRemaining).toBe(0.00);
    expect(summary.categoryBreakdown).toHaveLength(1);
    expect(summary.categoryBreakdown[0].category).toBe('venue');
  });
});