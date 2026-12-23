import { useRouter } from 'next/router';
import Customer from '@/components/screens/Customer';
export default function CustomerPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  return <Customer id={r.query.id} />;
}
