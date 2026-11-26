export type HealthStatus = {
  status: "ok";
  service: string;
  version: string;
  commit: string | null;
  environment: string;
  timestamp: string;
};

type HealthInput = {
  env?: Record<string, string | undefined>;
  now?: Date;
};

/**
 * Monta o payload do health check. Função pura (recebe env e relógio)
 * para ser testável sem subir o servidor Next.
 */
export function getHealth({ env = process.env, now = new Date() }: HealthInput = {}): HealthStatus {
  return {
    status: "ok",
    service: "lancakit",
    version: env.npm_package_version ?? "0.1.0",
    commit: env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    environment: env.VERCEL_ENV ?? env.NODE_ENV ?? "development",
    timestamp: now.toISOString(),
  };
}
