require('./v154-env.cjs');
const {app}=require('../../apps/api/dist/src/server.js');
app.listen(4155,'127.0.0.1',()=>console.log('v154 local production API ready'));
