import type { Meta, StoryObj } from '@storybook/react';
import { Skeleton } from './primitives.js';

const meta: Meta<typeof Skeleton> = {
  title: 'Primitives/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Skeleton>;

export const Line: Story = { args: { width: 240, height: 14 } };
export const Block: Story = { args: { width: 112, height: 32, radius: 8 } };
export const Labelled: Story = { args: { width: 112, height: 32, label: 'Loading' } };
