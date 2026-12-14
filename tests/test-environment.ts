/** The unit suite never constructs a Prisma client with a live datasource. */
Object.assign(process.env,{
 NODE_ENV:'test',DATABASE_URL:'postgresql://test:test@127.0.0.1:1/isolated',ALLOW_REMOTE_DATABASE:'false',
 JWT_SECRET:'v182-isolated-test-secret-never-use-in-production',RECAPTCHA_ENABLED:'false',TURNSTILE_ENABLED:'false',
});
