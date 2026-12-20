import type { Meta, StoryObj } from '@storybook/react';
import { Table } from './Table';

interface Row {
  id: string;
  donor: string;
  amount: string;
}

const meta: Meta<typeof Table<Row>> = {
  title: 'UI/Table',
  component: Table,
};

export default meta;
type Story = StoryObj<typeof Table<Row>>;

export const Default: Story = {
  render: () => (
    <Table<Row>
      keyOf={(r) => r.id}
      sortKey="amount"
      sortDir="desc"
      onSort={() => {}}
      columns={[
        { key: 'id', header: 'Receipt', render: (r) => `#${r.id}` },
        { key: 'donor', header: 'Donor', render: (r) => r.donor },
        { key: 'amount', header: 'Amount', align: 'right', sortable: true, render: (r) => r.amount },
      ]}
      rows={[
        { id: '000001', donor: 'GABC...XYZ1', amount: '120 XLM' },
        { id: '000002', donor: 'GDEF...UVW2', amount: '45 XLM' },
      ]}
    />
  ),
};
