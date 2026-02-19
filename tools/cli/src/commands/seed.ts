export default async function seed(): Promise<void> {
  const { execSync } = await import('node:child_process');
  try {
    execSync('pnpm --filter @nexus/db db:seed', { stdio: 'inherit' });
    console.log('Seeding completed successfully.');
  } catch (error) {
    console.error('Seeding failed.');
    process.exit(1);
  }
}
