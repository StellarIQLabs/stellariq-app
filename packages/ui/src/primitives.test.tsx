import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Skeleton } from './primitives.js';

describe('Skeleton', () => {
  it('renders with width, height, radius and aria-hidden', () => {
    const { container } = render(<Skeleton width={120} height={24} radius={10} />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.style.width).toBe('120px');
    expect(el.style.height).toBe('24px');
    expect(el.style.borderRadius).toBe('10px');
  });
});
