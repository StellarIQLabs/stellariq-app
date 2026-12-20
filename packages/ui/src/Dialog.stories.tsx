import type { Meta, StoryObj } from '@storybook/react';
import { Dialog } from './Dialog.js';
import { Button } from './Button.js';

const meta: Meta<typeof Dialog> = {
  title: 'Primitives/Dialog',
  component: Dialog,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Dialog>;

export const Open: Story = {
  args: {
    open: true,
    onClose: () => {},
    title: 'Confirm donation',
    children: (
      <div className="space-y-4">
        <p className="text-sm text-muted">Send 25 XLM to support this verified campaign.</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost">Cancel</Button>
          <Button variant="primary">Confirm</Button>
        </div>
      </div>
    ),
  },
};
