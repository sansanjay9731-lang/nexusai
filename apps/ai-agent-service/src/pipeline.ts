import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { eq } from 'drizzle-orm';
import { generateCode, requestFix, trackUsage } from '@nexus/ai-client';
import { getDb, apps, agentTasks, templates } from '@nexus/db';
import { createLogger, MAX_FIX_ITERATIONS, APP_STATUS, AGENT_TASK_STATUS } from '@nexus/common';
import type { GeneratedFile } from '@nexus/common';

const execAsync = promisify(exec);
const logger = createLogger('ai-pipeline');

const GENERATED_APPS_DIR = process.env.GENERATED_APPS_DIR || './generated_apps';

export async function runGenerationPipeline(
  tenantId: string,
  appId: string,
  taskId: string,
): Promise<void> {
  const db = getDb();

  try {
    // Mark task as running
    await db
      .update(agentTasks)
      .set({ status: AGENT_TASK_STATUS.RUNNING, startedAt: new Date() })
      .where(eq(agentTasks.id, taskId));

    // Get app details
    const app = await db.query.apps.findFirst({
      where: eq(apps.id, appId),
    });
    if (!app) throw new Error(`App ${appId} not found`);

    // Get template
    let prompt: string;
    if (app.templateId) {
      const template = await db.query.templates.findFirst({
        where: eq(templates.id, app.templateId),
      });
      if (!template) throw new Error(`Template ${app.templateId} not found`);

      // Simple template rendering
      prompt = template.promptTemplate.replace(
        /\{\{(\w+)\}\}/g,
        (_, key) => String((app.parameters as Record<string, unknown>)?.[key] ?? ''),
      );
    } else {
      prompt = `Generate a SaaS application named "${app.name}". ${app.description || ''}`;
    }

    // Update app status
    await db.update(apps).set({ status: APP_STATUS.GENERATING, updatedAt: new Date() }).where(eq(apps.id, appId));

    // Step 1: Generate code
    logger.info({ appId, taskId }, 'Starting code generation');
    const result = await generateCode({ prompt });

    // Track costs
    trackUsage(tenantId, 'claude-sonnet-4-20250514', result.tokensUsed.input, result.tokensUsed.output);

    let totalTokens = result.tokensUsed.input + result.tokensUsed.output;
    let files = result.files;

    // Step 2: Write files to disk
    const appDir = join(GENERATED_APPS_DIR, tenantId, appId);
    await writeFilesToDisk(appDir, files);

    // Step 3: Validate
    await db.update(apps).set({ status: APP_STATUS.VALIDATING, updatedAt: new Date() }).where(eq(apps.id, appId));

    let iteration = 0;
    let validationErrors = await validateCode(appDir);

    // Step 4: Fix loop
    while (validationErrors.length > 0 && iteration < MAX_FIX_ITERATIONS) {
      iteration++;
      logger.info({ appId, iteration, errorCount: validationErrors.length }, 'Running fix iteration');

      await db
        .update(apps)
        .set({ fixIterations: iteration, lastError: validationErrors.join('\n'), updatedAt: new Date() })
        .where(eq(apps.id, appId));

      const fixResult = await requestFix(prompt, files, validationErrors);
      trackUsage(
        tenantId,
        'claude-sonnet-4-20250514',
        fixResult.tokensUsed.input,
        fixResult.tokensUsed.output,
      );
      totalTokens += fixResult.tokensUsed.input + fixResult.tokensUsed.output;
      files = fixResult.files;

      await writeFilesToDisk(appDir, files);
      validationErrors = await validateCode(appDir);
    }

    if (validationErrors.length > 0) {
      throw new Error(`Validation failed after ${MAX_FIX_ITERATIONS} iterations: ${validationErrors.join('; ')}`);
    }

    // Success
    await db
      .update(apps)
      .set({
        status: APP_STATUS.BUILDING,
        generatedPath: appDir,
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(apps.id, appId));

    await db
      .update(agentTasks)
      .set({
        status: AGENT_TASK_STATUS.COMPLETED,
        completedAt: new Date(),
        tokensUsed: totalTokens,
        output: { fileCount: files.length, directory: appDir },
        updatedAt: new Date(),
      })
      .where(eq(agentTasks.id, taskId));

    logger.info({ appId, taskId, fileCount: files.length, totalTokens }, 'Generation pipeline complete');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error({ appId, taskId, error: errorMessage }, 'Generation pipeline failed');

    await db
      .update(apps)
      .set({ status: APP_STATUS.FAILED, lastError: errorMessage, updatedAt: new Date() })
      .where(eq(apps.id, appId));

    await db
      .update(agentTasks)
      .set({
        status: AGENT_TASK_STATUS.FAILED,
        error: errorMessage,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(agentTasks.id, taskId));
  }
}

async function writeFilesToDisk(baseDir: string, files: GeneratedFile[]): Promise<void> {
  for (const file of files) {
    const fullPath = join(baseDir, file.path);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.content, 'utf-8');
  }
  logger.info({ baseDir, fileCount: files.length }, 'Files written to disk');
}

async function validateCode(appDir: string): Promise<string[]> {
  const errors: string[] = [];

  try {
    // Check if package.json exists
    await import(`${appDir}/package.json`, { with: { type: 'json' } }).catch(() => {
      errors.push('Missing package.json');
    });

    // Try to run npm install + typecheck if package.json exists
    if (errors.length === 0) {
      try {
        await execAsync('npm install --ignore-scripts', { cwd: appDir, timeout: 60000 });
      } catch (e) {
        errors.push(`npm install failed: ${(e as Error).message}`);
      }

      // Check for TypeScript errors if tsconfig exists
      try {
        await execAsync('npx tsc --noEmit 2>&1', { cwd: appDir, timeout: 30000 });
      } catch (e) {
        const output = (e as any).stdout || (e as any).stderr || '';
        if (output.includes('error TS')) {
          errors.push(`TypeScript errors: ${output.slice(0, 500)}`);
        }
      }
    }
  } catch (e) {
    errors.push(`Validation error: ${(e as Error).message}`);
  }

  return errors;
}
