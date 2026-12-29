export type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

export type Bindings = { DB: D1Database; WEB_ORIGINS: string; WRITE_LIMIT?: Limiter; HORIZON_RPC_URL?: string; RPC_URL?: string };

export type AppEnv = { Bindings: Bindings };
