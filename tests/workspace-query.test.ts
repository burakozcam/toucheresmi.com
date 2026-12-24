import {test} from 'node:test';
import assert from 'node:assert/strict';
import {navigationMatches} from '../apps/web/lib/workspace-query';
test('v212 arama yalnız navigasyonda Türkçe, kısaltma ve sınırlı yazım hatası toleransı sağlar',()=>{
 for(const [query,label]of [['ERİŞİM KOD','Öğrenci Erişim Kodları'],['rapr','Rapor Merkezi'],['rapr','Sınav Sonuçları'],['snav','Sınav Sonuçları'],['not defteri','Not Defterim'],['krn','Sınavlarım'],['xls','Excel araçları'],['krono','Kronometre'],['sim','Sınav Simülatörü'],['yönetci','Yönetici Notları'],['sinva','Sınav Sonuçları']])assert(navigationMatches(query,label),query);
 for(const [query,label]of [['matematik','Kurumlar'],['xyz','Not Defterim'],['a','PDF'],['rapor silme','Rapor Önizleme'],['bambaşka öğrenci','Erişim Kodları']])assert.equal(navigationMatches(query,label),false,query);
});
