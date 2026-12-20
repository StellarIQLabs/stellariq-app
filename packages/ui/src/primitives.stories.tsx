import type { Meta, StoryObj } from '@storybook/react';
import { Stat, Badge, Skeleton } from './primitives.js';

const meta: Meta<typeof Stat> = {
  title: 'Primitives/Stat',
  component: Stat,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Stat>;

export const Volume: Story = {
  args: { label: 'Volume 24h', value: '$12.8M', change: 2.14 },
};

export const Loading: Story = {
  args: { label: 'TVL', value: '-', loading: true },
};

export const ErrorState: Story = {
  args: { label: 'Trades', value: '-', error: 'Upstream data unavailable' },
};

export const LongValue: Story = {
  args: {
    label: 'Cumulative Protocol Settlement Volume',
    value: '$1,234,567,890.1234567 USDC',
    change: 14.82,
    hint: 'Wraps cleanly on narrow containers',
  },
};

export const Tones: Story = {
  args: { label: 'Badge tones', value: '' },
  render: () => (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <Badge tone="neutral">Neutral</Badge>
      <Badge tone="positive">Verified</Badge>
      <Badge tone="warning">Unverified</Badge>
      <Badge tone="accent">XLM/USDC</Badge>
      <Badge tone="negative">-2.14%</Badge>
    </div>
  ),
};

export const SkeletonPreview: Story = {
  args: { label: 'Skeleton', value: '' },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 240 }}>
      <Skeleton width={160} height={20} radius={8} />
      <Skeleton width="100%" height={12} radius={4} />
    </div>
  ),
};

export const BadgeLongLabel: Story = {
  args: { label: 'Badge long label', value: '' },
  render: () => (
    <div style={{ maxWidth: 160 }}>
      <Badge tone="accent">Verified Humanitarian Relief Campaign</Badge>
    </div>
  ),
};
