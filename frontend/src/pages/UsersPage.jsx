import MainLayout from '../components/layout/MainLayout.jsx';
import UserToolbar from '../components/users/UserToolbar.jsx';
import UserFormCard from '../components/users/UserFormCard.jsx';
import UserTable from '../components/users/UserTable.jsx';

export default function UsersPage() {
  return (
    <MainLayout>
      <div className="space-y-6">
        <UserToolbar />
        <UserFormCard />
        <UserTable />
      </div>
    </MainLayout>
  );
}
