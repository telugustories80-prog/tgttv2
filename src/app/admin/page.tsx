import { RbacDashboard } from '@/components/RbacDashboard';

export default function AdminPage() {
  return <RbacDashboard requireAdmin={true} />;
}
