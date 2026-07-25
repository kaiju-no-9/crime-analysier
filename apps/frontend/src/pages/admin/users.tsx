import * as React from 'react';
import { Helmet } from 'react-helmet-async';
import { mockEmployees } from '@/lib/mock-data';

export default function Users() {
  const [users, setUsers] = React.useState(mockEmployees);

  const handleRoleChange = (id: string, newRole: string) => {
    setUsers(users.map(u => u.id === id ? { ...u, role: newRole as any } : u));
    // In a real app, this would trigger a mutation and toast
    console.log(`Updated user ${id} to role ${newRole}`);
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <Helmet>
        <title>User Management — CACIP Admin</title>
        <meta name="description" content="Manage platform user accounts, assign roles, and control access permissions across officer, analyst, supervisor, and admin levels." />
        <meta property="og:title" content="User Management — CACIP Admin" />
        <meta property="og:description" content="Role and access management for Karnataka State Police platform users." />
      </Helmet>
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage platform access and roles</p>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name & ID</th>
              <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Unit / Rank</th>
              <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Role</th>
              <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right">Last Login</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-5 py-4">
                  <div className="font-semibold text-sm">{user.name}</div>
                  <div className="text-xs text-muted-foreground font-mono mt-0.5">{user.email}</div>
                </td>
                <td className="px-5 py-4">
                  <div className="text-sm">{user.unit}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{user.rank}</div>
                </td>
                <td className="px-5 py-4">
                  <select 
                    className="h-8 px-2 rounded border border-input bg-background text-sm font-medium focus:ring-1 focus:ring-primary"
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                  >
                    <option value="Officer">Officer</option>
                    <option value="Analyst">Analyst</option>
                    <option value="Supervisor">Supervisor</option>
                    <option value="Admin">Admin</option>
                  </select>
                </td>
                <td className="px-5 py-4 text-right text-sm tabular-nums text-muted-foreground">
                  {new Date(user.lastLogin).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
