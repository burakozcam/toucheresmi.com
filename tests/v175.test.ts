import test from 'node:test';
import assert from 'node:assert/strict';
import {matchBrowserLocation} from '../apps/web/lib/browser-location';
test('v175 location matches only Turkish administrative boundaries, handles uncertain districts and rejects IP guesses',()=>{
 const known={countryCode:'TR',lookupSource:'reverseGeocoding',principalSubdivisionCode:'TR-34',principalSubdivision:'İstanbul',localityInfo:{administrative:[{name:'Kadıköy',adminLevel:6}]}};
 assert.deepEqual(matchBrowserLocation(known,60),{city:'İstanbul',district:'Kadıköy'});
 assert.deepEqual(matchBrowserLocation({...known,localityInfo:{administrative:[{name:'Moda',adminLevel:10}]}},60),{city:'İstanbul',district:''});
 assert.deepEqual(matchBrowserLocation(known,20000),{city:'İstanbul',district:''});
 assert.equal(matchBrowserLocation(known,60000),null);assert.equal(matchBrowserLocation({...known,countryCode:'DE'},20),null);
 assert.equal(matchBrowserLocation({...known,lookupSource:'ipGeolocation'},20),null);
 assert.deepEqual(matchBrowserLocation({...known,principalSubdivisionCode:undefined,principalSubdivision:'İstanbul İli'},20),{city:'İstanbul',district:'Kadıköy'});
 assert.deepEqual(matchBrowserLocation({...known,localityInfo:{administrative:[{name:'Kadıköy',adminLevel:6},{name:'Üsküdar',adminLevel:6}]}},20),{city:'İstanbul',district:''});
});
