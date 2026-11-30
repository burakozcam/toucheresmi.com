import {studentNumberKey} from './result-identity';
import {SecurityError} from './security-errors';
export type PortalScope={schoolId:string;studentNo:string;academicYear?:string};
export function assertPortalScope(portal:PortalScope,scope?:PortalScope){
 if(scope&&(portal.schoolId!==scope.schoolId||studentNumberKey(portal.studentNo)!==studentNumberKey(scope.studentNo)||scope.academicYear&&portal.academicYear!==scope.academicYear))throw new SecurityError(403,'Kod seçilen kurum, öğrenci ve akademik yılla eşleşmiyor. Kendi erişim kodunu kontrol et.');
}
