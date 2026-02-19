export default async function migrate(): Promise<void> {
  // Delegates to the db package migrate script
  const { execSync } = await import('node:child_process');
  try {
    execSync('pnpm --filter @nexus/db db:migrate', { stdio: 'inherit' });
    console.log('Migrations completed successfully.');
  } catch (error) {
    console.error('Migration failed.');
    process.exit(1);
  }
}
