'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await apiClient.listTemplates();
      if (res.data) setTemplates(res.data);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Templates</h2>

      {loading ? (
        <p className="text-gray-500">Loading templates...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template: any) => (
            <div key={template.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="px-2 py-1 bg-nexus-100 text-nexus-700 text-xs font-medium rounded-full">
                  {template.category}
                </span>
                {template.isBuiltIn && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">
                    Built-in
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{template.name}</h3>
              <p className="text-sm text-gray-600 mb-4">{template.description}</p>
              <a
                href={`/dashboard/apps?templateId=${template.id}`}
                className="text-sm text-nexus-600 hover:text-nexus-800 font-medium"
              >
                Use Template
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
