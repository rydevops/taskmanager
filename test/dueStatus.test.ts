import { describe, expect, it } from 'vitest';

import { daysUntilDue, getDueStatus } from '../src/dueStatus';

const NOW = new Date(2030, 0, 10); // 2030-01-10, local midnight

describe('daysUntilDue', () => {
  it('returns null when there is no due date', () => {
    expect(daysUntilDue({ dueDate: null }, NOW)).toBeNull();
  });

  it('returns the number of whole days until the due date', () => {
    expect(daysUntilDue({ dueDate: '2030-01-13' }, NOW)).toBe(3);
  });

  it('returns a negative number when the due date has passed', () => {
    expect(daysUntilDue({ dueDate: '2030-01-05' }, NOW)).toBe(-5);
  });

  it('returns 0 when the due date is today', () => {
    expect(daysUntilDue({ dueDate: '2030-01-10' }, NOW)).toBe(0);
  });
});

describe('getDueStatus', () => {
  it('returns "none" when there is no due date', () => {
    expect(getDueStatus({ dueDate: null, completed: false }, NOW)).toBe('none');
  });

  it('returns "overdue" for a past due date on an incomplete task', () => {
    expect(getDueStatus({ dueDate: '2030-01-05', completed: false }, NOW)).toBe('overdue');
  });

  it('returns "due-soon" when due within the threshold (inclusive)', () => {
    expect(getDueStatus({ dueDate: '2030-01-10', completed: false }, NOW)).toBe('due-soon');
    expect(getDueStatus({ dueDate: '2030-01-13', completed: false }, NOW)).toBe('due-soon');
  });

  it('returns "upcoming" when due date is further out than the threshold', () => {
    expect(getDueStatus({ dueDate: '2030-01-20', completed: false }, NOW)).toBe('upcoming');
  });

  it('returns "upcoming" instead of "overdue"/"due-soon" for completed tasks', () => {
    expect(getDueStatus({ dueDate: '2030-01-01', completed: true }, NOW)).toBe('upcoming');
  });
});
