import Docker from 'dockerode';
import { createLogger, DEFAULT_CONTAINER_PORT_RANGE } from '@nexus/common';
import type { DeploymentInfo } from '@nexus/common';

const logger = createLogger('container-manager');
const docker = new Docker({ socketPath: '/var/run/docker.sock' });

const allocatedPorts = new Set<number>();

export function allocatePort(): number {
  const { min, max } = DEFAULT_CONTAINER_PORT_RANGE;
  for (let port = min; port <= max; port++) {
    if (!allocatedPorts.has(port)) {
      allocatedPorts.add(port);
      return port;
    }
  }
  throw new Error('No available ports');
}

export function releasePort(port: number): void {
  allocatedPorts.delete(port);
}

export async function createAndStartContainer(
  imageName: string,
  containerName: string,
  port: number,
  envVars?: Record<string, string>,
): Promise<DeploymentInfo> {
  logger.info({ imageName, containerName, port }, 'Creating container');

  const env = Object.entries(envVars || {}).map(([k, v]) => `${k}=${v}`);
  env.push(`PORT=3000`);

  const container = await docker.createContainer({
    Image: imageName,
    name: containerName,
    Env: env,
    ExposedPorts: { '3000/tcp': {} },
    HostConfig: {
      PortBindings: {
        '3000/tcp': [{ HostPort: String(port) }],
      },
      RestartPolicy: { Name: 'unless-stopped' },
      Memory: 256 * 1024 * 1024, // 256MB
      CpuShares: 256,
      NetworkMode: 'nexus-network',
    },
    Labels: {
      'nexus.managed': 'true',
      'nexus.container-name': containerName,
    },
  });

  await container.start();

  const info = await container.inspect();

  logger.info({ containerId: info.Id, containerName, port }, 'Container started');

  return {
    containerId: info.Id,
    containerName,
    port,
    url: `http://localhost:${port}`,
    status: 'running',
  };
}

export async function stopContainer(containerId: string): Promise<void> {
  try {
    const container = docker.getContainer(containerId);
    await container.stop({ t: 10 });
    logger.info({ containerId }, 'Container stopped');
  } catch (err) {
    logger.warn({ containerId, error: (err as Error).message }, 'Failed to stop container');
  }
}

export async function removeContainer(containerId: string): Promise<void> {
  try {
    const container = docker.getContainer(containerId);
    await container.remove({ force: true });
    logger.info({ containerId }, 'Container removed');
  } catch (err) {
    logger.warn({ containerId, error: (err as Error).message }, 'Failed to remove container');
  }
}

export async function checkContainerHealth(containerId: string): Promise<'healthy' | 'unhealthy'> {
  try {
    const container = docker.getContainer(containerId);
    const info = await container.inspect();
    return info.State.Running ? 'healthy' : 'unhealthy';
  } catch {
    return 'unhealthy';
  }
}

export async function getContainerLogs(containerId: string, tail: number = 100): Promise<string> {
  const container = docker.getContainer(containerId);
  const logs = await container.logs({
    stdout: true,
    stderr: true,
    tail,
    timestamps: true,
  });
  return logs.toString();
}
