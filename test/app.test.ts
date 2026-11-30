import { describe, expect, it } from 'vitest';

import { getGreeting } from '../src/app';

describe('getGreeting', () => {
  it('returns a welcome message that includes the given name', () => {
    expect(getGreeting('Ada')).toBe('Welcome to Task Manager, Ada!');
  });
});
