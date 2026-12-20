import type { Meta, StoryObj } from '@storybook/react';
import { ToastProvider, useToast } from './Toast.js';
import { Button } from './Button.js';

function ToastDemo() {
  const { showToast } = useToast();
  return <Button onClick={() => showToast('Copied')}>Trigger toast</Button>;
}

const meta: Meta<typeof ToastProvider> = {
  title: 'Primitives/Toast',
  component: ToastProvider,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ToastProvider>;

export const Default: Story = {
  args: { children: null },
  render: () => (
    <ToastProvider>
      <ToastDemo />
    </ToastProvider>
  ),
};
