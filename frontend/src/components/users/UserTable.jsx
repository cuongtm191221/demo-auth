import Button from '../common/Button.jsx';

const SAMPLE_USERS = [
  {
    id: 1,
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    created_at: '2026-12-14',
  },
  {
    id: 2,
    name: 'Nguyen Van An',
    email: 'an.nguyen@example.com',
    role: 'user',
    created_at: '2026-12-14',
  },
  {
    id: 3,
    name: 'Tran Thi Binh',
    email: 'binh.tran@example.com',
    role: 'user',
    created_at: '2026-12-14',
  },
];

export default function UserTable() {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3.5">
                ID
              </th>
              <th scope="col" className="px-6 py-3.5">
                Họ tên
              </th>
              <th scope="col" className="px-6 py-3.5">
                Email
              </th>
              <th scope="col" className="px-6 py-3.5">
                Vai trò
              </th>
              <th scope="col" className="px-6 py-3.5">
                Ngày tạo
              </th>
              <th scope="col" className="px-6 py-3.5 text-right">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {SAMPLE_USERS.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium text-slate-900">#{user.id}</td>
                <td className="px-6 py-4 font-medium text-slate-900">{user.name}</td>
                <td className="px-6 py-4 text-slate-600">{user.email}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      user.role === 'admin'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-500">{user.created_at}</td>
                <td className="px-6 py-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <Button variant="secondary" className="px-3 py-1.5 text-xs">
                      Sửa
                    </Button>
                    <Button variant="danger" className="px-3 py-1.5 text-xs">
                      Xóa
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
