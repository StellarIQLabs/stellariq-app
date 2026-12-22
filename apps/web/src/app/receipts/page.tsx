import { redirect } from 'next/navigation';

// Donations are listed on the home page; keep breadcrumb links working.
export default function Page() {
  redirect('/#donations'); // #28: scroll to donations section
}
