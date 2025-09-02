import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { guestsTable } from '../db/schema';
import { type CreateGuestInput, type GuestQuery } from '../schema';
import { getGuests, getGuestById } from '../handlers/get_guests';

// Test guest data
const testGuests = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    phone: '555-0101',
    rsvp_status: 'accepted' as const,
    meal_choice: 'chicken' as const,
    plus_one: true,
    plus_one_name: 'Jane Doe',
    plus_one_meal_choice: 'fish' as const,
    dietary_restrictions: 'No nuts',
    notes: 'Groomsman'
  },
  {
    name: 'Alice Smith',
    email: 'alice@example.com',
    phone: '555-0102',
    rsvp_status: 'pending' as const,
    meal_choice: null,
    plus_one: false,
    plus_one_name: null,
    plus_one_meal_choice: null,
    dietary_restrictions: null,
    notes: 'Bridesmaid'
  },
  {
    name: 'Bob Johnson',
    email: null,
    phone: '555-0103',
    rsvp_status: 'declined' as const,
    meal_choice: null,
    plus_one: false,
    plus_one_name: null,
    plus_one_meal_choice: null,
    dietary_restrictions: 'Vegetarian',
    notes: null
  }
];

describe('getGuests', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all guests when no filter is provided', async () => {
    // Create test guests
    await db.insert(guestsTable)
      .values(testGuests)
      .execute();

    const results = await getGuests();

    expect(results).toHaveLength(3);
    expect(results[0].name).toEqual('John Doe');
    expect(results[0].email).toEqual('john@example.com');
    expect(results[0].rsvp_status).toEqual('accepted');
    expect(results[0].meal_choice).toEqual('chicken');
    expect(results[0].plus_one).toEqual(true);
    expect(results[0].plus_one_name).toEqual('Jane Doe');
    expect(results[0].created_at).toBeInstanceOf(Date);
  });

  it('should return empty array when no guests exist', async () => {
    const results = await getGuests();

    expect(results).toHaveLength(0);
  });

  it('should filter guests by RSVP status', async () => {
    // Create test guests
    await db.insert(guestsTable)
      .values(testGuests)
      .execute();

    const query: GuestQuery = { rsvp_status: 'accepted' };
    const results = await getGuests(query);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('John Doe');
    expect(results[0].rsvp_status).toEqual('accepted');
  });

  it('should filter guests by pending RSVP status', async () => {
    // Create test guests
    await db.insert(guestsTable)
      .values(testGuests)
      .execute();

    const query: GuestQuery = { rsvp_status: 'pending' };
    const results = await getGuests(query);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Alice Smith');
    expect(results[0].rsvp_status).toEqual('pending');
  });

  it('should return empty array when filtering by non-existent RSVP status', async () => {
    // Create test guests (none with 'accepted' status)
    const pendingGuests = testGuests.map(g => ({ ...g, rsvp_status: 'pending' as const }));
    await db.insert(guestsTable)
      .values(pendingGuests)
      .execute();

    const query: GuestQuery = { rsvp_status: 'accepted' };
    const results = await getGuests(query);

    expect(results).toHaveLength(0);
  });

  it('should handle guests with null fields correctly', async () => {
    const guestWithNulls = {
      name: 'Test Guest',
      email: null,
      phone: null,
      rsvp_status: 'pending' as const,
      meal_choice: null,
      plus_one: false,
      plus_one_name: null,
      plus_one_meal_choice: null,
      dietary_restrictions: null,
      notes: null
    };

    await db.insert(guestsTable)
      .values([guestWithNulls])
      .execute();

    const results = await getGuests();

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Test Guest');
    expect(results[0].email).toBeNull();
    expect(results[0].phone).toBeNull();
    expect(results[0].meal_choice).toBeNull();
    expect(results[0].plus_one_name).toBeNull();
  });
});

describe('getGuestById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return a guest by ID', async () => {
    // Create test guest
    const insertResults = await db.insert(guestsTable)
      .values([testGuests[0]])
      .returning()
      .execute();

    const guestId = insertResults[0].id;
    const result = await getGuestById(guestId);

    expect(result).toBeDefined();
    expect(result!.id).toEqual(guestId);
    expect(result!.name).toEqual('John Doe');
    expect(result!.email).toEqual('john@example.com');
    expect(result!.rsvp_status).toEqual('accepted');
    expect(result!.meal_choice).toEqual('chicken');
    expect(result!.plus_one).toEqual(true);
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return null when guest does not exist', async () => {
    const result = await getGuestById(999);

    expect(result).toBeNull();
  });

  it('should return guest with all null optional fields', async () => {
    const guestWithNulls = {
      name: 'Minimal Guest',
      email: null,
      phone: null,
      rsvp_status: 'pending' as const,
      meal_choice: null,
      plus_one: false,
      plus_one_name: null,
      plus_one_meal_choice: null,
      dietary_restrictions: null,
      notes: null
    };

    const insertResults = await db.insert(guestsTable)
      .values([guestWithNulls])
      .returning()
      .execute();

    const guestId = insertResults[0].id;
    const result = await getGuestById(guestId);

    expect(result).toBeDefined();
    expect(result!.name).toEqual('Minimal Guest');
    expect(result!.email).toBeNull();
    expect(result!.phone).toBeNull();
    expect(result!.meal_choice).toBeNull();
    expect(result!.dietary_restrictions).toBeNull();
    expect(result!.notes).toBeNull();
  });

  it('should handle meal choices and plus one information correctly', async () => {
    const guestWithPlusOne = {
      name: 'Guest With Plus One',
      email: 'guest@example.com',
      phone: '555-0199',
      rsvp_status: 'accepted' as const,
      meal_choice: 'vegetarian' as const,
      plus_one: true,
      plus_one_name: 'Plus One Name',
      plus_one_meal_choice: 'vegan' as const,
      dietary_restrictions: 'Gluten free',
      notes: 'Special guest'
    };

    const insertResults = await db.insert(guestsTable)
      .values([guestWithPlusOne])
      .returning()
      .execute();

    const guestId = insertResults[0].id;
    const result = await getGuestById(guestId);

    expect(result).toBeDefined();
    expect(result!.meal_choice).toEqual('vegetarian');
    expect(result!.plus_one).toEqual(true);
    expect(result!.plus_one_name).toEqual('Plus One Name');
    expect(result!.plus_one_meal_choice).toEqual('vegan');
    expect(result!.dietary_restrictions).toEqual('Gluten free');
  });
});