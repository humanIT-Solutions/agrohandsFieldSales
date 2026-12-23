import { useRouter } from 'next/router';
import Route, { todayNumber } from '@/components/screens/Route';
export default function RoutePage() {
  const r = useRouter();
  if (!r.isReady) return null;
  const day = r.query.day != null ? Number(r.query.day) : todayNumber();
  return <Route key={day} weekday={day} />;
}
