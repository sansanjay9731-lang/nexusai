const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('nexus_token', token);
    }
  }

  getToken(): string | null {
    if (!this.token && typeof window !== 'undefined') {
      this.token = localStorage.getItem('nexus_token');
    }
    return this.token;
  }

  clearToken(): void {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('nexus_token');
    }
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data: ApiResponse<T> = await res.json();

    if (!data.success && data.error?.code === 'UNAUTHORIZED') {
      this.clearToken();
    }

    return data;
  }

  // Auth
  async register(email: string, password: string, name: string) {
    return this.request<{ accessToken: string; refreshToken: string; user: any }>(
      'POST', '/auth/register', { email, password, name },
    );
  }

  async login(email: string, password: string) {
    return this.request<{ accessToken: string; refreshToken: string; user: any }>(
      'POST', '/auth/login', { email, password },
    );
  }

  async getMe() {
    return this.request<any>('GET', '/auth/me');
  }

  // Tenants
  async listTenants() {
    return this.request<any[]>('GET', '/tenants');
  }

  async createTenant(data: { name: string; slug: string; description?: string }) {
    return this.request<any>('POST', '/tenants', data);
  }

  async getTenant(id: string) {
    return this.request<any>('GET', `/tenants/${id}`);
  }

  // Templates
  async listTemplates() {
    return this.request<any[]>('GET', '/templates');
  }

  async getTemplate(id: string) {
    return this.request<any>('GET', `/templates/${id}`);
  }

  // Apps / Agents
  async generateApp(data: { name: string; description?: string; templateId?: string; parameters?: Record<string, unknown> }) {
    return this.request<{ appId: string; taskId: string; status: string }>(
      'POST', '/agents/generate', data,
    );
  }

  async listApps() {
    return this.request<any[]>('GET', '/agents/apps');
  }

  async getApp(id: string) {
    return this.request<any>('GET', `/agents/apps/${id}`);
  }

  async getTaskStatus(taskId: string) {
    return this.request<any>('GET', `/agents/tasks/${taskId}`);
  }

  // Deployments
  async deployApp(appId: string) {
    return this.request<{ deploymentId: string; status: string }>(
      'POST', '/deployments', { appId },
    );
  }

  async listDeployments() {
    return this.request<any[]>('GET', '/deployments');
  }

  async getDeployment(id: string) {
    return this.request<any>('GET', `/deployments/${id}`);
  }

  async stopDeployment(id: string) {
    return this.request<any>('POST', `/deployments/${id}/stop`);
  }

  async getDeploymentLogs(id: string) {
    return this.request<{ logs: string }>('GET', `/deployments/${id}/logs`);
  }
}

export const apiClient = new ApiClient();
