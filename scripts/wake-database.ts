import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const TIMEOUT_MS = 90_000;

type Domain = { domain: string };
type Service = {
  serviceName: string;
  domains: { customDomains: Domain[]; serviceDomains: Domain[] };
  latestDeployment: { status: string } | null;
};
type Status = {
  environments: {
    edges: {
      node: { name: string; serviceInstances: { edges: { node: Service }[] } };
    }[];
  };
};

const [databaseName, environmentName] = process.argv.slice(2);

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function readServices(): Service[] {
  const output = execFileSync("railway", ["status", "--json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  const status: Status = JSON.parse(output);
  const environment = status.environments.edges.find(
    ({ node }) => node.name === environmentName,
  );
  if (!environment) fail(`no Railway environment called '${environmentName}'`);
  return environment.node.serviceInstances.edges.map(({ node }) => node);
}

function isSleeping(services: Service[]): boolean {
  const database = services.find((s) => s.serviceName === databaseName);
  if (!database)
    fail(
      `no service called '${databaseName}' in '${environmentName}' (set RAILWAY_DB_SERVICE to one of: ${services.map((s) => s.serviceName).join(", ")})`,
    );
  return database.latestDeployment?.status === "SLEEPING";
}

const services = readServices();
if (!isSleeping(services)) process.exit(0);

const domain = services
  .flatMap(({ domains }) => [
    ...domains.customDomains,
    ...domains.serviceDomains,
  ])
  .at(0)?.domain;
if (!domain)
  fail(
    `'${databaseName}' is asleep, and '${environmentName}' has no site to wake it with`,
  );

console.log(`The database is asleep, waking it through https://${domain} ...`);
const deadline = Date.now() + TIMEOUT_MS;
while (Date.now() < deadline) {
  const answered = await fetch(`https://${domain}/api/activities?pageSize=1`, {
    signal: AbortSignal.timeout(deadline - Date.now()),
  }).then(
    ({ ok }) => ok,
    () => false,
  );
  if (answered && !isSleeping(readServices())) process.exit(0);
  await sleep(2_000);
}
fail("the database didn't wake up; open the site and try again");
