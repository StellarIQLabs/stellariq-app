import type { Meta, StoryObj } from '@storybook/react';
import { ProgressBar } from './ProgressBar.js';

const meta: Meta<typeof ProgressBar> = {
  title: 'Primitives/ProgressBar',
  component: ProgressBar,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ProgressBar>;

export const Default: Story = { args: { pct: 64, size: 'md' } };
export const Large: Story = { args: { pct: 82, size: 'lg' } };
export const Clamped: Story = { args: { pct: 140, size: 'md' } };
