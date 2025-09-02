import { type UpdateTaskInput, type Task } from '../schema';

export const updateTask = async (input: UpdateTaskInput): Promise<Task> => {
  // This is a placeholder declaration! Real code should be implemented here.
  // The goal of this handler is updating an existing task record in the database.
  // It should validate the input and update only the provided fields, preserving existing data for omitted fields.
  // When status is updated to 'completed', it should set the completed_date automatically.
  const completedDate = input.status === 'completed' && input.completed_date === undefined 
    ? new Date() 
    : input.completed_date !== undefined ? input.completed_date : null;

  return Promise.resolve({
    id: input.id,
    title: input.title || 'Existing Task',
    description: input.description !== undefined ? input.description : null,
    status: input.status || 'pending',
    priority: input.priority || 'medium',
    due_date: input.due_date !== undefined ? input.due_date : null,
    completed_date: completedDate,
    assigned_to: input.assigned_to !== undefined ? input.assigned_to : null,
    vendor_id: input.vendor_id !== undefined ? input.vendor_id : null,
    notes: input.notes !== undefined ? input.notes : null,
    created_at: new Date()
  } as Task);
};