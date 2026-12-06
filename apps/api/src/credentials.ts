import crypto from "node:crypto";
import { env } from "./config";
export const credentialVersion = (passwordHash: string) => crypto.createHmac("sha256", env.JWT_SECRET).update(passwordHash).digest("hex");

// Recovery permissions are invalid when the registered recipient or dealer identity changes.
export const passwordOperationVersion = (user: {passwordHash:string;email:string;role:string;dealerId:string|null}) => crypto.createHmac("sha256", env.JWT_SECRET).update(JSON.stringify(["password-operation-v167",credentialVersion(user.passwordHash),user.email.toLowerCase(),user.role,user.dealerId])).digest("hex");
