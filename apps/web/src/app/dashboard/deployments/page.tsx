'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeployments();
  }, []);

  async function loadDeployments() {
    const res = await apiClient.listDeployments();
    if (res.data) setDeployments(res.data);
    setLoading(false);
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-700',
    building: 'bg-yellow-100 text-yellow-700',
    deploying: 'bg-blue-100 text-blue-700',
    running: 'bg-green-100 text-green-700',
    stopped: 'bg-gray-100 text-gray-700',
    failed: 'bg-red-100 text-red-700',
  };

  async function handleStop(id: string) {
    await apiClient.stopDeployment(id);
    loadDeployments();
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Deployments</h2>

      {loading ? (
        <p className="text-gray-500">Loading deployments...</p>
      ) : deployments.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <p className="text-gray-500">No deployments yet. Deploy an app to get started!</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Container</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">URL</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Health</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {deployments.map((d: any) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{d.containerName || d.id}</div>
                    <div className="text-xs text-gray-500 font-mono">{d.containerId?.slice(0, 12)}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[d.status] || ''}`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {d.url ? (
                      <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-nexus-600 hover:underline">
                        {d.url}
                      </a>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={d.healthStatus === 'healthy' ? 'text-green-600' : 'text-red-600'}>
                      {d.healthStatus || 'unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4 space-x-3">
                    {d.status === 'running' && (
                      <button
                        onClick={() => handleStop(d.id)}
                        className="text-sm text-red-600 hover:text-red-800"
                      >
                        Stop
                      </button>
                    )}
                    <a href={`/dashboard/deployments/${d.id}`} className="text-sm text-nexus-600 hover:text-nexus-800">
                      Details
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
