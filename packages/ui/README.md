# `@stellariq/ui`

Shared StellarIQ design system tokens, primitives, and chart components.

## Components

### `Button`

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'danger'` | `'primary'` | Visual style |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Button size |
| `loading` | `boolean` | `false` | Shows loading state |

```tsx
<Button variant="primary" size="md">Donate</Button>
```

### `Card`

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — | Card heading |
| `subtitle` | `string` | — | Supporting text |
| `action` | `ReactNode` | — | Header action slot |
| `children` | `ReactNode` | — | Card body |
| `className` | `string` | — | Extra CSS classes |

```tsx
<Card title="Campaign" subtitle="Active">Content</Card>
```

### `Table`

| Prop | Type | Default | Description |
|---|---|---|---|
| `columns` | `Column<T>[]` | — | Column definitions |
| `data` | `T[]` | — | Row items |

```tsx
<Table columns={[{ key: 'id', header: 'ID' }]} data={rows} />
```

### `Stat`

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | — | Metric label |
| `value` | `string \| number` | — | Metric value |
| `change` | `string` | — | Delta indicator |
| `loading` | `boolean` | `false` | Loading skeleton |
| `error` | `string` | — | Error message |
| `hint` | `string` | — | Helper text |

```tsx
<Stat label="Total Raised" value="1,250 XLM" />
```

### `Badge`

| Prop | Type | Default | Description |
|---|---|---|---|
| `tone` | `'neutral' \| 'positive' \| 'warning' \| 'negative' \| 'accent'` | `'neutral'` | Semantic tone |
| `children` | `ReactNode` | — | Badge label |
| `className` | `string` | — | Extra CSS classes |

```tsx
<Badge tone="positive">Verified</Badge>
```

### `EmptyState`

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — | Empty state title |
| `hint` | `string` | — | Optional guidance |

```tsx
<EmptyState title="No donations yet" hint="Be the first to contribute." />
```

### `Spinner`

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | `'Loading…'` | Accessible status label |

```tsx
<Spinner label="Loading campaign…" />
```

### `Tooltip`

| Prop | Type | Default | Description |
|---|---|---|---|
| `content` | `ReactNode` | — | Tooltip text/content |
| `children` | `ReactElement` | — | Focusable trigger element |
| `className` | `string` | — | Wrapper classes |

```tsx
<Tooltip content="GABCD...WXYZ">
  <button type="button">GABCD…WXYZ</button>
</Tooltip>
```

### `Link`

| Prop | Type | Default | Description |
|---|---|---|---|
| `href` | `string` | — | Target URL |
| `external` | `boolean` | auto-detected (`https://`) | Opens in new tab with icon & sr-only notice |
| `children` | `ReactNode` | — | Link label |

```tsx
<Link href="https://stellar.expert/explorer/testnet">View on Explorer</Link>
```

### `LineChart`, `BarsChart`, `PriceChart`

| Prop | Type | Description |
|---|---|---|
| `data` | `ChartPoint[]` | Data points (`{ label, value }`) |
| `height` | `number` | Chart height in pixels |

```tsx
<LineChart data={[{ label: 'Day 1', value: 100 }]} />
```
