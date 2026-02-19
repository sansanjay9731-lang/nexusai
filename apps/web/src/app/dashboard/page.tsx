'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

interface Stats {
  apps: number;
  deployments: number;
  templates: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ apps: 0, deployments: 0, templates: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const [appsRes, deploymentsRes, templatesRes] = await Promise.all([
          apiClient.listApps(),
          apiClient.listDeployments(),
          apiClient.listTemplates(),
        ]);
        setStats({
          apps: appsRes.data?.length ?? 0,
          deployments: deploymentsRes.data?.length ?? 0,
          templates: templatesRes.data?.length ?? 0,
        });
      } catch {
        // Stats will remain at 0
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  const cards = [
    { label: 'Apps', value: stats.apps, color: 'bg-nexus-500' },
    { label: 'Deployments', value: stats.deployments, color: 'bg-green-500' },
    { label: 'Templates', value: stats.templates, color: 'bg-purple-500' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {loading ? '-' : card.value}
                </p>
              </div>
              <div className={`w-12 h-12 ${card.color} rounded-lg opacity-20`} />
            </div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="flex gap-4">
          <a
            href="/dashboard/apps"
            className="px-4 py-2 bg-nexus-600 text-white rounded-lg hover:bg-nexus-700 transition-colors text-sm font-medium"
          >
            Create New App
          </a>
          <a
            href="/dashboard/templates"
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors text-sm font-medium"
          >
            Browse Templates
          </a>
        </div>
      </div>
    </div>
  );
}
