import { useRouter } from 'next/router';
import Visit from '@/components/screens/Visit';
export default function VisitPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  return <Visit id={r.query.id} />;
}
