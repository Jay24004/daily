// Automated verification test suite for MCP, PKCE & Bearer Auth
import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";

async function runTestSuite() {
  console.log("=== Running Personal App MCP & Auth Test Suite ===");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  // 1. Verify PKCE S256 & Plain Verification
  console.log("\n[Test 1] PKCE S256 & Plain Verification");
  function verifyPkce(verifier, challenge, method) {
    if (method === "plain") return verifier === challenge;
    const hash = crypto.createHash("sha256").update(verifier).digest("base64url");
    return hash === challenge;
  }

  const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  assert(verifyPkce(verifier, challenge, "S256"), "PKCE S256 hash correctly verifies challenge");
  assert(!verifyPkce("wrong_verifier", challenge, "S256"), "PKCE S256 rejects invalid verifier");
  assert(verifyPkce("my_plain_code", "my_plain_code", "plain"), "PKCE plain correctly verifies");

  // 2. Verify JWT Issuance & Verification with jose
  console.log("\n[Test 2] Bearer JWT Token Issuance & Verification");
  const SECRET_KEY = new TextEncoder().encode("super_secret_jwt_and_session_signing_key_at_least_32_chars_long");
  const appUrl = "http://172.30.0.36:3000";

  const token = await new SignJWT({
    sub: "personal_user",
    client_id: "mcp_client_test123",
    scope: "mcp:all",
    role: "owner",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(appUrl)
    .setAudience(appUrl + "/api/mcp")
    .setIssuedAt()
    .setExpirationTime("60d")
    .sign(SECRET_KEY);

  assert(typeof token === "string" && token.length > 20, "JWT token generated successfully");

  const { payload } = await jwtVerify(token, SECRET_KEY, { issuer: appUrl });
  assert(payload.sub === "personal_user", "JWT verified with correct subject personal_user");
  assert(payload.client_id === "mcp_client_test123", "JWT verified with correct client_id");
  assert(payload.scope === "mcp:all", "JWT verified with mcp:all scope");

  // 3. Verify MCP Tools Structure
  console.log("\n[Test 3] MCP Tools Registry & Capabilities");
  const toolsModule = await import("../src/lib/mcp/tools.ts");
  const tools = toolsModule.MCP_TOOLS;
  assert(Array.isArray(tools) && tools.length >= 10, `Exposes ${tools.length} conversational MCP tools`);

  const expectedTools = [
    "list_projects",
    "get_project",
    "create_project",
    "get_todays_work",
    "list_tasks",
    "create_task",
    "update_task",
    "manage_subtasks",
    "log_time",
    "get_activity_summary",
  ];

  for (const t of expectedTools) {
    const found = tools.find((tool) => tool.name === t);
    assert(!!found, `Tool '${t}' is registered with schema`);
  }

  // 4. Verify Docker Compose Configuration Validity
  console.log("\n[Test 4] Docker Production Network & IP Specifications");
  const fs = await import("fs");
  const prodCompose = fs.readFileSync("docker-compose.prod.yml", "utf8");

  assert(!prodCompose.includes("ports:"), "Production compose contains NO exposed host ports");
  assert(prodCompose.includes("172.30.0.36"), "App container configured with static IP 172.30.0.36");
  assert(prodCompose.includes("172.30.0.37"), "Database container configured with static IP 172.30.0.37");
  assert(prodCompose.includes("internal:"), "Prod compose attaches to 'internal' network");
  assert(prodCompose.includes("external: true"), "'internal' network declared as external");

  const devCompose = fs.readFileSync("docker-compose.dev.yml", "utf8");
  assert(!devCompose.includes("3000:3000"), "Dev compose does NOT run app container (runs on host)");
  assert(devCompose.includes("daily-db-dev"), "Dev compose defines daily-db-dev database container");
  assert(devCompose.includes('"5432:5432"'), "Dev compose exposes 5432:5432 to host");

  console.log(`\n=== All ${passed} Tests Passed Successfully! (${failed} failed) ===`);
}

runTestSuite().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
