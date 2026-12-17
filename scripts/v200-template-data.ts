import {syntheticHighSchool} from '../tests/fixtures/v200-high-school';
import {highSchoolRows} from '../apps/api/lib/high-school-key';
console.log(JSON.stringify(['9','10','11','12','TYT','AYT','YDT'].map(kind=>({kind,rows:highSchoolRows(syntheticHighSchool(kind))}))));
