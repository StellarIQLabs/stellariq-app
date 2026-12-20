import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Tabs } from './Tabs.js';

describe('Tabs (#87)', () => {
  it('supports arrow-key navigation with automatic activation', () => {
    render(
      <Tabs
        items={[
          { id: 'active', label: 'Active', content: <p>Active panel</p> },
          { id: 'ended', label: 'Ended', content: <p>Ended panel</p> },
          { id: 'closed', label: 'Closed', content: <p>Closed panel</p> },
        ]}
      />
    );

    const firstTab = screen.getByRole('tab', { name: 'Active' });
    expect(firstTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Active panel')).toBeInTheDocument();

    fireEvent.keyDown(firstTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Ended' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Ended panel')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Ended' }), { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Closed' })).toHaveAttribute('aria-selected', 'true');
  });
});
