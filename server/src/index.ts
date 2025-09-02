import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createGuestInputSchema,
  updateGuestInputSchema,
  guestQuerySchema,
  createVendorInputSchema,
  updateVendorInputSchema,
  vendorQuerySchema,
  createExpenseInputSchema,
  updateExpenseInputSchema,
  expenseQuerySchema,
  createTaskInputSchema,
  updateTaskInputSchema,
  taskQuerySchema
} from './schema';

// Import handlers
import { createGuest } from './handlers/create_guest';
import { getGuests, getGuestById } from './handlers/get_guests';
import { updateGuest } from './handlers/update_guest';
import { deleteGuest } from './handlers/delete_guest';

import { createVendor } from './handlers/create_vendor';
import { getVendors, getVendorById } from './handlers/get_vendors';
import { updateVendor } from './handlers/update_vendor';
import { deleteVendor } from './handlers/delete_vendor';

import { createExpense } from './handlers/create_expense';
import { getExpenses, getExpenseById, getBudgetSummary } from './handlers/get_expenses';
import { updateExpense } from './handlers/update_expense';
import { deleteExpense } from './handlers/delete_expense';

import { createTask } from './handlers/create_task';
import { getTasks, getTaskById, getTasksByVendor } from './handlers/get_tasks';
import { updateTask } from './handlers/update_task';
import { deleteTask } from './handlers/delete_task';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Guest management routes
  createGuest: publicProcedure
    .input(createGuestInputSchema)
    .mutation(({ input }) => createGuest(input)),

  getGuests: publicProcedure
    .input(guestQuerySchema.optional())
    .query(({ input }) => getGuests(input)),

  getGuestById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getGuestById(input.id)),

  updateGuest: publicProcedure
    .input(updateGuestInputSchema)
    .mutation(({ input }) => updateGuest(input)),

  deleteGuest: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteGuest(input.id)),

  // Vendor management routes
  createVendor: publicProcedure
    .input(createVendorInputSchema)
    .mutation(({ input }) => createVendor(input)),

  getVendors: publicProcedure
    .input(vendorQuerySchema.optional())
    .query(({ input }) => getVendors(input)),

  getVendorById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getVendorById(input.id)),

  updateVendor: publicProcedure
    .input(updateVendorInputSchema)
    .mutation(({ input }) => updateVendor(input)),

  deleteVendor: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteVendor(input.id)),

  // Budget/Expense management routes
  createExpense: publicProcedure
    .input(createExpenseInputSchema)
    .mutation(({ input }) => createExpense(input)),

  getExpenses: publicProcedure
    .input(expenseQuerySchema.optional())
    .query(({ input }) => getExpenses(input)),

  getExpenseById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getExpenseById(input.id)),

  getBudgetSummary: publicProcedure
    .query(() => getBudgetSummary()),

  updateExpense: publicProcedure
    .input(updateExpenseInputSchema)
    .mutation(({ input }) => updateExpense(input)),

  deleteExpense: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteExpense(input.id)),

  // Task management routes
  createTask: publicProcedure
    .input(createTaskInputSchema)
    .mutation(({ input }) => createTask(input)),

  getTasks: publicProcedure
    .input(taskQuerySchema.optional())
    .query(({ input }) => getTasks(input)),

  getTaskById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getTaskById(input.id)),

  getTasksByVendor: publicProcedure
    .input(z.object({ vendorId: z.number() }))
    .query(({ input }) => getTasksByVendor(input.vendorId)),

  updateTask: publicProcedure
    .input(updateTaskInputSchema)
    .mutation(({ input }) => updateTask(input)),

  deleteTask: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteTask(input.id)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Wedding Planner TRPC server listening at port: ${port}`);
}

start();