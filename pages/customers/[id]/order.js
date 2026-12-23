import { useRouter } from 'next/router';
import Order from '@/components/screens/Order';
export default function OrderPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  return <Order id={r.query.id} />;
}
