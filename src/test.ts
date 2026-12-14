import { hashRefreshToken } from "./utils/refreshToken.js";

const token = "my-secret-refresh-token";

console.log(hashRefreshToken(token));
console.log(hashRefreshToken(token));