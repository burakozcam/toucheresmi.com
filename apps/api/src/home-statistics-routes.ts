import {CountdownStore} from './countdown-settings';
import {liveStatistics} from './live-statistics';
import {liveStatisticLabels} from '../lib/statistic-definitions';
import express from 'express';
import {z} from 'zod';
import {env} from './config';
import {requireAuth,requireRole} from './auth';
import {StatisticsStore,statisticLabels} from './home-statistics';
export const homeStatisticsRouter=express.Router(),homeStatisticsStore=new StatisticsStore(env.STORAGE_DIR);
homeStatisticsRouter.get('/api/home-statistics',async(_q,r,n)=>{try{const {published}=await homeStatisticsStore.read();r.setHeader('Cache-Control','no-store');if(!published.enabled){r.json({...published,cards:[]});return}const counts=await liveStatistics();r.json({...published,measuredAt:counts.measuredAt,source:'verified-database-aggregates',cards:published.cards.filter(c=>c.visible).map(c=>({...c,value:counts[c.id],label:liveStatisticLabels[c.id]}))});}catch(e){n(e);}});
homeStatisticsRouter.get('/api/admin/home-statistics',requireAuth,requireRole('SUPER_ADMIN'),async(_q,r,n)=>{try{r.setHeader('Cache-Control','no-store');r.json({...await homeStatisticsStore.read(),labels:liveStatisticLabels,live:await liveStatistics().catch(()=>null)});}catch(e){n(e);}});
homeStatisticsRouter.put('/api/admin/home-statistics',requireAuth,requireRole('SUPER_ADMIN'),async(q,r,n)=>{try{const input=z.object({data:z.unknown(),revision:z.string().max(80),publish:z.boolean()}).strict().parse(q.body);r.setHeader('Cache-Control','no-store');r.json(await homeStatisticsStore.write(input.data,input.revision,input.publish));}catch(e){n(e);}});

export const countdownStore=new CountdownStore(env.STORAGE_DIR);
homeStatisticsRouter.get('/api/lgs-countdown',async(_q,r,n)=>{try{r.setHeader('Cache-Control','no-store');r.json((await countdownStore.read()).data)}catch(e){n(e)}});
homeStatisticsRouter.get('/api/admin/lgs-countdown',requireAuth,requireRole('SUPER_ADMIN'),async(_q,r,n)=>{try{r.setHeader('Cache-Control','no-store');r.json(await countdownStore.read())}catch(e){n(e)}});
homeStatisticsRouter.put('/api/admin/lgs-countdown',requireAuth,requireRole('SUPER_ADMIN'),async(q,r,n)=>{try{const input=z.object({data:z.unknown(),revision:z.string().max(80)}).strict().parse(q.body);r.setHeader('Cache-Control','no-store');r.json(await countdownStore.write(input.data,input.revision))}catch(e){n(e)}});

export const yksCountdownStore=new CountdownStore(env.STORAGE_DIR,'yks');
homeStatisticsRouter.get('/api/yks-countdown',async(_q,r,n)=>{try{r.setHeader('Cache-Control','no-store');r.json((await yksCountdownStore.read()).data)}catch(e){n(e)}});
homeStatisticsRouter.get('/api/admin/yks-countdown',requireAuth,requireRole('SUPER_ADMIN'),async(_q,r,n)=>{try{r.setHeader('Cache-Control','no-store');r.json(await yksCountdownStore.read())}catch(e){n(e)}});
homeStatisticsRouter.put('/api/admin/yks-countdown',requireAuth,requireRole('SUPER_ADMIN'),async(q,r,n)=>{try{const input=z.object({data:z.unknown(),revision:z.string().max(80)}).strict().parse(q.body);r.setHeader('Cache-Control','no-store');r.json(await yksCountdownStore.write(input.data,input.revision))}catch(e){n(e)}});
