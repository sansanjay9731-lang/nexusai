import Docker from 'dockerode';
import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { createLogger } from '@nexus/common';
import type { BuildResult } from '@nexus/common';

const execAsync = promisify(exec);
const logger = createLogger('docker-builder');

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

export async function buildImage(
  appDir: string,
  imageName: string,
): Promise<BuildResult> {
  logger.info({ appDir, imageName }, 'Building Docker image');

  // Create a tar archive of the app directory
  const tarPath = join(appDir, '..', `${imageName.replace(/[/:]/g, '_')}.tar`);
  await execAsync(`tar -cf "${tarPath}" -C "${appDir}" .`);

  const tarStream = createReadStream(tarPath);
  const stream = await docker.buildImage(tarStream, {
    t: imageName,
    dockerfile: 'Dockerfile',
  });

  // Collect build logs
  const buildLogs = await new Promise<string>((resolve, reject) => {
    let logs = '';
    docker.modem.followProgress(
      stream,
      (err: Error | null, output: any[]) => {
        if (err) reject(err);
        else resolve(logs);
      },
      (event: any) => {
        if (event.stream) logs += event.stream;
        if (event.error) logs += `ERROR: ${event.error}\n`;
      },
    );
  });

  // Get image info
  const image = docker.getImage(imageName);
  const imageInfo = await image.inspect();

  logger.info({ imageName, imageId: imageInfo.Id }, 'Docker image built successfully');

  // Clean up tar
  await execAsync(`rm -f "${tarPath}"`).catch(() => {});

  return {
    imageId: imageInfo.Id,
    imageName,
    buildLogs,
  };
}

export async function removeImage(imageName: string): Promise<void> {
  try {
    const image = docker.getImage(imageName);
    await image.remove({ force: true });
    logger.info({ imageName }, 'Docker image removed');
  } catch (err) {
    logger.warn({ imageName, error: (err as Error).message }, 'Failed to remove image');
  }
}
