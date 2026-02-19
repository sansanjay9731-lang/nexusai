import type { ROLES, APP_STATUS, DEPLOYMENT_STATUS, AGENT_TASK_STATUS } from './constants.js';

export type Role = (typeof ROLES)[keyof typeof ROLES];
export type AppStatus = (typeof APP_STATUS)[keyof typeof APP_STATUS];
export type DeploymentStatus = (typeof DEPLOYMENT_STATUS)[keyof typeof DEPLOYMENT_STATUS];
export type AgentTaskStatus = (typeof AGENT_TASK_STATUS)[keyof typeof AGENT_TASK_STATUS];

export interface JwtPayload {
  sub: string; // user id
  email: string;
  tenantId: string | null;
  roles: Role[];
  iat?: number;
  exp?: number;
}

export interface ApiResponse<T = unknown> {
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

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface ServiceHealthCheck {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  timestamp: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface GenerationResult {
  files: GeneratedFile[];
  description: string;
  dependencies: Record<string, string>;
}

export interface BuildResult {
  imageId: string;
  imageName: string;
  buildLogs: string;
}

export interface DeploymentInfo {
  containerId: string;
  containerName: string;
  port: number;
  url: string;
  status: DeploymentStatus;
}
