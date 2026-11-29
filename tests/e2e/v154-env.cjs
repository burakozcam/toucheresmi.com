const database='postgresql://ksqa:ks153-local-only@127.0.0.1:55453/ks153?schema=v154';
if(process.env.DATABASE_URL&&process.env.DATABASE_URL!==database)throw Error('v154 requires the dedicated local test schema');
Object.assign(process.env,{
 NODE_ENV:'test',DATABASE_URL:database,JWT_SECRET:'v154-synthetic-local-only-session-secret',MFA_ENCRYPTION_KEY:'54'.repeat(32),
 TXT_STORAGE_KEY:'v154-local-only-storage-encryption-key',STORAGE_DIR:'/tmp/ks154-storage',RECAPTCHA_ENABLED:'false',
 TURNSTILE_ENABLED:'false',WEB_ORIGIN:'http://127.0.0.1:3155',RATE_LIMIT_STORE:'memory',ALLOW_REMOTE_DATABASE:'false',SMTP_HOST:''
});
