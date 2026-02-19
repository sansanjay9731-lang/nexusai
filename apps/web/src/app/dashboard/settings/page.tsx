'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await apiClient.getMe();
      if (res.data) setUser(res.data);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Settings</h2>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Profile</h3>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : user ? (
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Name</dt>
              <dd className="text-sm text-gray-900">{user.name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Email</dt>
              <dd className="text-sm text-gray-900">{user.email}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">User ID</dt>
              <dd className="text-sm font-mono text-gray-900">{user.id}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Tenant ID</dt>
              <dd className="text-sm font-mono text-gray-900">{user.tenantId || 'None'}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-gray-500">Not authenticated</p>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">API Configuration</h3>
        <p className="text-sm text-gray-600 mb-2">
          API endpoint: <code className="bg-gray-100 px-2 py-1 rounded">http://localhost/api/v1</code>
        </p>
        <p className="text-sm text-gray-600">
          Include the <code className="bg-gray-100 px-2 py-1 rounded">Authorization: Bearer &lt;token&gt;</code> header in all requests.
        </p>
      </div>
    </div>
  );
}
