import { useRouter } from 'next/router';
import { SchemeDetail } from '@/components/screens/Schemes';
export default function SchemeDetailPage() {
  const r = useRouter();
  if (!r.isReady) return null;
  return <SchemeDetail id={r.query.id} />;
}
