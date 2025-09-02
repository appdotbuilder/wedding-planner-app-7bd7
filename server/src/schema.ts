import { z } from 'zod';

// Enums for various options
export const rsvpStatusEnum = z.enum(['pending', 'accepted', 'declined']);
export type RSVPStatus = z.infer<typeof rsvpStatusEnum>;

export const mealChoiceEnum = z.enum(['chicken', 'beef', 'fish', 'vegetarian', 'vegan', 'none']);
export type MealChoice = z.infer<typeof mealChoiceEnum>;

export const taskStatusEnum = z.enum(['pending', 'in_progress', 'completed']);
export type TaskStatus = z.infer<typeof taskStatusEnum>;

export const taskPriorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);
export type TaskPriority = z.infer<typeof taskPriorityEnum>;

export const expenseCategoryEnum = z.enum([
  'venue', 'catering', 'photography', 'flowers', 'music', 'attire', 'transportation', 
  'decorations', 'invitations', 'rings', 'honeymoon', 'other'
]);
export type ExpenseCategory = z.infer<typeof expenseCategoryEnum>;

export const vendorServiceTypeEnum = z.enum([
  'venue', 'catering', 'photography', 'videography', 'flowers', 'music', 'dj', 
  'band', 'officiant', 'transportation', 'bakery', 'planning', 'other'
]);
export type VendorServiceType = z.infer<typeof vendorServiceTypeEnum>;

// Guest schema
export const guestSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  rsvp_status: rsvpStatusEnum,
  meal_choice: mealChoiceEnum.nullable(),
  plus_one: z.boolean(),
  plus_one_name: z.string().nullable(),
  plus_one_meal_choice: mealChoiceEnum.nullable(),
  dietary_restrictions: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Guest = z.infer<typeof guestSchema>;

// Input schemas for guests
export const createGuestInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  rsvp_status: rsvpStatusEnum.default('pending'),
  meal_choice: mealChoiceEnum.nullable(),
  plus_one: z.boolean().default(false),
  plus_one_name: z.string().nullable(),
  plus_one_meal_choice: mealChoiceEnum.nullable(),
  dietary_restrictions: z.string().nullable(),
  notes: z.string().nullable()
});

export type CreateGuestInput = z.infer<typeof createGuestInputSchema>;

export const updateGuestInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  rsvp_status: rsvpStatusEnum.optional(),
  meal_choice: mealChoiceEnum.nullable().optional(),
  plus_one: z.boolean().optional(),
  plus_one_name: z.string().nullable().optional(),
  plus_one_meal_choice: mealChoiceEnum.nullable().optional(),
  dietary_restrictions: z.string().nullable().optional(),
  notes: z.string().nullable().optional()
});

export type UpdateGuestInput = z.infer<typeof updateGuestInputSchema>;

// Budget/Expense schema
export const expenseSchema = z.object({
  id: z.number(),
  category: expenseCategoryEnum,
  description: z.string(),
  budgeted_amount: z.number(),
  actual_amount: z.number().nullable(),
  vendor_id: z.number().nullable(),
  due_date: z.coerce.date().nullable(),
  paid_date: z.coerce.date().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Expense = z.infer<typeof expenseSchema>;

// Input schemas for expenses
export const createExpenseInputSchema = z.object({
  category: expenseCategoryEnum,
  description: z.string().min(1),
  budgeted_amount: z.number().nonnegative(),
  actual_amount: z.number().nonnegative().nullable(),
  vendor_id: z.number().nullable(),
  due_date: z.coerce.date().nullable(),
  paid_date: z.coerce.date().nullable(),
  notes: z.string().nullable()
});

export type CreateExpenseInput = z.infer<typeof createExpenseInputSchema>;

export const updateExpenseInputSchema = z.object({
  id: z.number(),
  category: expenseCategoryEnum.optional(),
  description: z.string().min(1).optional(),
  budgeted_amount: z.number().nonnegative().optional(),
  actual_amount: z.number().nonnegative().nullable().optional(),
  vendor_id: z.number().nullable().optional(),
  due_date: z.coerce.date().nullable().optional(),
  paid_date: z.coerce.date().nullable().optional(),
  notes: z.string().nullable().optional()
});

export type UpdateExpenseInput = z.infer<typeof updateExpenseInputSchema>;

// Task schema
export const taskSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusEnum,
  priority: taskPriorityEnum,
  due_date: z.coerce.date().nullable(),
  completed_date: z.coerce.date().nullable(),
  assigned_to: z.string().nullable(),
  vendor_id: z.number().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Task = z.infer<typeof taskSchema>;

// Input schemas for tasks
export const createTaskInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable(),
  status: taskStatusEnum.default('pending'),
  priority: taskPriorityEnum.default('medium'),
  due_date: z.coerce.date().nullable(),
  assigned_to: z.string().nullable(),
  vendor_id: z.number().nullable(),
  notes: z.string().nullable()
});

export type CreateTaskInput = z.infer<typeof createTaskInputSchema>;

export const updateTaskInputSchema = z.object({
  id: z.number(),
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  status: taskStatusEnum.optional(),
  priority: taskPriorityEnum.optional(),
  due_date: z.coerce.date().nullable().optional(),
  completed_date: z.coerce.date().nullable().optional(),
  assigned_to: z.string().nullable().optional(),
  vendor_id: z.number().nullable().optional(),
  notes: z.string().nullable().optional()
});

export type UpdateTaskInput = z.infer<typeof updateTaskInputSchema>;

// Vendor schema
export const vendorSchema = z.object({
  id: z.number(),
  name: z.string(),
  service_type: vendorServiceTypeEnum,
  contact_person: z.string().nullable(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  website: z.string().url().nullable(),
  contract_amount: z.number().nullable(),
  contract_date: z.coerce.date().nullable(),
  service_date: z.coerce.date().nullable(),
  payment_terms: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Vendor = z.infer<typeof vendorSchema>;

// Input schemas for vendors
export const createVendorInputSchema = z.object({
  name: z.string().min(1),
  service_type: vendorServiceTypeEnum,
  contact_person: z.string().nullable(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  website: z.string().url().nullable(),
  contract_amount: z.number().nonnegative().nullable(),
  contract_date: z.coerce.date().nullable(),
  service_date: z.coerce.date().nullable(),
  payment_terms: z.string().nullable(),
  notes: z.string().nullable()
});

export type CreateVendorInput = z.infer<typeof createVendorInputSchema>;

export const updateVendorInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  service_type: vendorServiceTypeEnum.optional(),
  contact_person: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  website: z.string().url().nullable().optional(),
  contract_amount: z.number().nonnegative().nullable().optional(),
  contract_date: z.coerce.date().nullable().optional(),
  service_date: z.coerce.date().nullable().optional(),
  payment_terms: z.string().nullable().optional(),
  notes: z.string().nullable().optional()
});

export type UpdateVendorInput = z.infer<typeof updateVendorInputSchema>;

// Query parameter schemas
export const guestQuerySchema = z.object({
  rsvp_status: rsvpStatusEnum.optional()
});

export type GuestQuery = z.infer<typeof guestQuerySchema>;

export const taskQuerySchema = z.object({
  status: taskStatusEnum.optional(),
  priority: taskPriorityEnum.optional()
});

export type TaskQuery = z.infer<typeof taskQuerySchema>;

export const expenseQuerySchema = z.object({
  category: expenseCategoryEnum.optional()
});

export type ExpenseQuery = z.infer<typeof expenseQuerySchema>;

export const vendorQuerySchema = z.object({
  service_type: vendorServiceTypeEnum.optional()
});

export type VendorQuery = z.infer<typeof vendorQuerySchema>;