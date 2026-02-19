'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function AgentsPage() {
  const [taskId, setTaskId] = useState('');
  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!taskId) return;
    setLoading(true);
    const res = await apiClient.getTaskStatus(taskId);
    if (res.data) setTask(res.data);
    setLoading(false);
  }

  const statusColors: Record<string, string> = {
    queued: 'bg-gray-100 text-gray-700',
    running: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-700',
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Agent Tasks</h2>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Lookup Task</h3>
        <form onSubmit={handleLookup} className="flex gap-4">
          <input
            type="text"
            placeholder="Enter task ID (tsk_...)"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-nexus-600 text-white rounded-lg hover:bg-nexus-700 disabled:opacity-50 text-sm font-medium"
          >
            {loading ? 'Loading...' : 'Lookup'}
          </button>
        </form>
      </div>

      {task && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">{task.type} Task</h3>
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[task.status] || ''}`}>
              {task.status}
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Task ID</dt>
              <dd className="text-sm font-mono text-gray-900">{task.id}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">App ID</dt>
              <dd className="text-sm font-mono text-gray-900">{task.appId}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Tokens Used</dt>
              <dd className="text-sm text-gray-900">{task.tokensUsed || 0}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Attempts</dt>
              <dd className="text-sm text-gray-900">{task.attempts}</dd>
            </div>
            {task.error && (
              <div className="col-span-2">
                <dt className="text-sm font-medium text-red-500">Error</dt>
                <dd className="text-sm text-red-700 bg-red-50 p-3 rounded-lg mt-1">{task.error}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">Created</dt>
              <dd className="text-sm text-gray-900">{new Date(task.createdAt).toLocaleString()}</dd>
            </div>
            {task.completedAt && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Completed</dt>
                <dd className="text-sm text-gray-900">{new Date(task.completedAt).toLocaleString()}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
