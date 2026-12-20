import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card } from './Card.js';
import { Button } from './Button.js';

const meta: Meta = {
  title: 'UI/Theme',
};

export default meta;

export const ToggleTheme: StoryObj = {
  render: () => {
    const [theme, setTheme] = useState<'light' | 'dark'>('light');
    return (
      <div data-theme={theme} className="bg-background p-6 text-text">
        <Card className="space-y-4">
          <p className="text-sm text-muted">Active theme: {theme}</p>
          <Button onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}>
            Toggle theme
          </Button>
        </Card>
      </div>
    );
  },
};
