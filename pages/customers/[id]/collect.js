import { useRouter } from 'next/router';
import Collect from '@/components/screens/Collect';
export default function CollectPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  return <Collect id={r.query.id} />;
}
