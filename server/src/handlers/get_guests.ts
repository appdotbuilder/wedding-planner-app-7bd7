import { db } from '../db';
import { guestsTable } from '../db/schema';
import { type Guest, type GuestQuery } from '../schema';
import { eq } from 'drizzle-orm';

export const getGuests = async (query?: GuestQuery): Promise<Guest[]> => {
  try {
    // Build query with optional filter
    const results = query?.rsvp_status
      ? await db.select()
          .from(guestsTable)
          .where(eq(guestsTable.rsvp_status, query.rsvp_status))
          .execute()
      : await db.select()
          .from(guestsTable)
          .execute();

    // Convert numeric fields if any exist (none in guests table)
    return results.map(guest => ({
      ...guest,
      created_at: guest.created_at
    }));
  } catch (error) {
    console.error('Get guests failed:', error);
    throw error;
  }
};

export const getGuestById = async (id: number): Promise<Guest | null> => {
  try {
    const results = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    // Return the first (and only) result
    const guest = results[0];
    return {
      ...guest,
      created_at: guest.created_at
    };
  } catch (error) {
    console.error('Get guest by ID failed:', error);
    throw error;
  }
};