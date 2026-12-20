import type { Meta, StoryObj } from '@storybook/react';
import { Tooltip } from './Tooltip.js';

const meta: Meta<typeof Tooltip> = {
  title: 'UI/Tooltip',
  component: Tooltip,
};

export default meta;
type Story = StoryObj<typeof Tooltip>;

export const Default: Story = {
  render: () => (
    <Tooltip content="GABCD...WXYZ">
      <button type="button" className="rounded-sm border border-border px-2 py-1 font-mono text-xs">
        GABCD…WXYZ
      </button>
    </Tooltip>
  ),
};
