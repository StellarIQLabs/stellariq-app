import { notFound } from 'next/navigation';
import { CampaignDetail } from '@/components/give/CampaignDetail';

export const metadata = { title: 'Campaign' };

export default function CampaignPage({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) {
    notFound();
  }
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10">
      <CampaignDetail id={id} />
    </main>
  );
}
