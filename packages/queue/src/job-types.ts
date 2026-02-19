export interface AppGenerationJobData {
  tenantId: string;
  appId: string;
  templateId: string;
  parameters: Record<string, unknown>;
  userId: string;
}

export interface CodeValidationJobData {
  tenantId: string;
  appId: string;
  generatedPath: string;
  iteration: number;
}

export interface DockerBuildJobData {
  tenantId: string;
  appId: string;
  deploymentId: string;
  generatedPath: string;
  imageName: string;
}

export interface DeploymentJobData {
  tenantId: string;
  appId: string;
  deploymentId: string;
  imageId: string;
  imageName: string;
}

export interface HealthCheckJobData {
  tenantId: string;
  deploymentId: string;
  containerId: string;
  containerName: string;
}

export interface TenantSetupJobData {
  tenantId: string;
  tenantName: string;
  adminUserId: string;
}

export interface NotificationJobData {
  tenantId: string;
  type: 'app_generated' | 'build_complete' | 'deployment_ready' | 'deployment_failed' | 'health_alert';
  payload: Record<string, unknown>;
}

export type JobDataMap = {
  'app-generation': AppGenerationJobData;
  'code-validation': CodeValidationJobData;
  'docker-build': DockerBuildJobData;
  deployment: DeploymentJobData;
  'health-check': HealthCheckJobData;
  'tenant-setup': TenantSetupJobData;
  notifications: NotificationJobData;
};
