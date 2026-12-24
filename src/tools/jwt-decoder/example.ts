const encode = (value: object) =>
  btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** A made-up token. Its signature is a placeholder. */
export const EXAMPLE_TOKEN = [
  encode({ alg: "HS256", typ: "JWT" }),
  encode({ sub: "1234567890", name: "Example User", admin: false, iat: 1767225600, exp: 1767229200 }),
  "c2lnbmF0dXJlLXBsYWNlaG9sZGVy",
].join(".");
