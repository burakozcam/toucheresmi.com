require('./v155-env.cjs');
const {app}=require('../../apps/api/dist/src/server.js');
app.listen(4156,'127.0.0.1',()=>console.log('v155 local production API ready'));
