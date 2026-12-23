import { useRouter } from 'next/router';
import Customers from '@/components/screens/Customers';
export default function CustomersPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  const filter = r.query.filter || 'all';
  const pick = r.query.pick || undefined;
  return <Customers key={`${filter}:${pick || ''}`} startFilter={filter} pickFor={pick} />;
}
