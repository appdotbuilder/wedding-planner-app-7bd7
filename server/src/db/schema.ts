import { 
  serial, 
  text, 
  pgTable, 
  timestamp, 
  numeric, 
  boolean, 
  pgEnum 
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Define PostgreSQL enums
export const rsvpStatusEnum = pgEnum('rsvp_status', ['pending', 'accepted', 'declined']);
export const mealChoiceEnum = pgEnum('meal_choice', ['chicken', 'beef', 'fish', 'vegetarian', 'vegan', 'none']);
export const taskStatusEnum = pgEnum('task_status', ['pending', 'in_progress', 'completed']);
export const taskPriorityEnum = pgEnum('task_priority', ['low', 'medium', 'high', 'urgent']);
export const expenseCategoryEnum = pgEnum('expense_category', [
  'venue', 'catering', 'photography', 'flowers', 'music', 'attire', 'transportation', 
  'decorations', 'invitations', 'rings', 'honeymoon', 'other'
]);
export const vendorServiceTypeEnum = pgEnum('vendor_service_type', [
  'venue', 'catering', 'photography', 'videography', 'flowers', 'music', 'dj', 
  'band', 'officiant', 'transportation', 'bakery', 'planning', 'other'
]);

// Guests table
export const guestsTable = pgTable('guests', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  rsvp_status: rsvpStatusEnum('rsvp_status').notNull().default('pending'),
  meal_choice: mealChoiceEnum('meal_choice'),
  plus_one: boolean('plus_one').notNull().default(false),
  plus_one_name: text('plus_one_name'),
  plus_one_meal_choice: mealChoiceEnum('plus_one_meal_choice'),
  dietary_restrictions: text('dietary_restrictions'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Vendors table
export const vendorsTable = pgTable('vendors', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  service_type: vendorServiceTypeEnum('service_type').notNull(),
  contact_person: text('contact_person'),
  email: text('email'),
  phone: text('phone'),
  address: text('address'),
  website: text('website'),
  contract_amount: numeric('contract_amount', { precision: 10, scale: 2 }),
  contract_date: timestamp('contract_date'),
  service_date: timestamp('service_date'),
  payment_terms: text('payment_terms'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Expenses table
export const expensesTable = pgTable('expenses', {
  id: serial('id').primaryKey(),
  category: expenseCategoryEnum('category').notNull(),
  description: text('description').notNull(),
  budgeted_amount: numeric('budgeted_amount', { precision: 10, scale: 2 }).notNull(),
  actual_amount: numeric('actual_amount', { precision: 10, scale: 2 }),
  vendor_id: serial('vendor_id').references(() => vendorsTable.id),
  due_date: timestamp('due_date'),
  paid_date: timestamp('paid_date'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Tasks table
export const tasksTable = pgTable('tasks', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  status: taskStatusEnum('status').notNull().default('pending'),
  priority: taskPriorityEnum('priority').notNull().default('medium'),
  due_date: timestamp('due_date'),
  completed_date: timestamp('completed_date'),
  assigned_to: text('assigned_to'),
  vendor_id: serial('vendor_id').references(() => vendorsTable.id),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Define relationships
export const vendorsRelations = relations(vendorsTable, ({ many }) => ({
  expenses: many(expensesTable),
  tasks: many(tasksTable),
}));

export const expensesRelations = relations(expensesTable, ({ one }) => ({
  vendor: one(vendorsTable, {
    fields: [expensesTable.vendor_id],
    references: [vendorsTable.id],
  }),
}));

export const tasksRelations = relations(tasksTable, ({ one }) => ({
  vendor: one(vendorsTable, {
    fields: [tasksTable.vendor_id],
    references: [vendorsTable.id],
  }),
}));

// TypeScript types for the table schemas
export type Guest = typeof guestsTable.$inferSelect;
export type NewGuest = typeof guestsTable.$inferInsert;

export type Vendor = typeof vendorsTable.$inferSelect;
export type NewVendor = typeof vendorsTable.$inferInsert;

export type Expense = typeof expensesTable.$inferSelect;
export type NewExpense = typeof expensesTable.$inferInsert;

export type Task = typeof tasksTable.$inferSelect;
export type NewTask = typeof tasksTable.$inferInsert;

// Export all tables for drizzle relations
export const tables = {
  guests: guestsTable,
  vendors: vendorsTable,
  expenses: expensesTable,
  tasks: tasksTable,
};