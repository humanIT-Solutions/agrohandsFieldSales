import { useRouter } from 'next/router';
import { RouteShops, todayNumber } from '@/components/screens/Route';
export default function RouteAddPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  const day = r.query.day != null ? Number(r.query.day) : todayNumber();
  return <RouteShops key={day} weekday={day} />;
}
