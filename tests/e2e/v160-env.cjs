// Synthetic, local acceptance only. Never inherit a real database connection.
const database='postgresql://ksqa:ks155-local-only@127.0.0.1:55455/ks155?schema=v160';
if(process.env.DATABASE_URL&&process.env.DATABASE_URL!==database)throw Error('v160 requires the dedicated local test schema');
Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:database,JWT_SECRET:'v160-synthetic-local-only-session-secret',MFA_ENCRYPTION_KEY:'60'.repeat(32),TXT_STORAGE_KEY:'v160-local-only-storage-encryption-key',STORAGE_DIR:'/tmp/ks160-storage',RECAPTCHA_ENABLED:'false',TURNSTILE_ENABLED:'false',WEB_ORIGIN:'http://127.0.0.1:3160',RATE_LIMIT_STORE:'memory',ALLOW_REMOTE_DATABASE:'false',SMTP_HOST:''});
