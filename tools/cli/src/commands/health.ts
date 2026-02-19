const SERVICES = [
  { name: 'api-gateway', port: 3000 },
  { name: 'auth-service', port: 3001 },
  { name: 'tenant-service', port: 3002 },
  { name: 'ai-agent-service', port: 3003 },
  { name: 'deployment-service', port: 3004 },
  { name: 'template-service', port: 3005 },
  { name: 'web', port: 3010 },
];

export default async function health(): Promise<void> {
  console.log('Checking service health...\n');

  for (const service of SERVICES) {
    try {
      const response = await fetch(`http://localhost:${service.port}/health`, {
        signal: AbortSignal.timeout(3000),
      });
      const data = (await response.json()) as { status: string; uptime: number };
      console.log(`  ${service.name.padEnd(25)} ${data.status === 'healthy' ? 'HEALTHY' : 'DEGRADED'}  (uptime: ${data.uptime}s)`);
    } catch {
      console.log(`  ${service.name.padEnd(25)} UNREACHABLE`);
    }
  }

  console.log('');
}
