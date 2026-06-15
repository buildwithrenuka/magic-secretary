import { AdminDashboard } from '@/components/AdminDashboard';

export const metadata = {
    title: 'Admin — Magic Secretary',
    robots: { index: false, follow: false },
};

export default function AdminPage() {
    return <AdminDashboard />;
}
