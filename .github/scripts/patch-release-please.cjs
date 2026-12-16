// Release Please 17.6.0 uses getComponent() for linked-version membership,
// but that returns "" when include-component-in-tag is false. Use the
// configured component as a fallback *only* within the linked-versions
// plugin; getComponent() elsewhere must keep producing the legacy v* tag.
// This deliberately fails closed if the pinned action's bundle changes.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const file = process.argv[2];
if (!file) throw new Error("Pass the pinned release-please action bundle path");
const original = fs.readFileSync(file, "utf8");
const start = original.indexOf("class LinkedVersions extends plugin_1.ManifestPlugin {");
const end = original.indexOf("exports.LinkedVersions = LinkedVersions;", start);
if (start < 0 || end < 0 || original.indexOf("class LinkedVersions extends plugin_1.ManifestPlugin {", start + 1) !== -1) {
  throw new Error("Could not uniquely locate the linked-versions plugin");
}
let plugin = original.slice(start, end);
for (const expression of [
  "await strategy.getComponent()",
  "await strategiesByPath[path].getComponent()",
]) {
  const before = `const component = ${expression};`;
  const after = `const component = (${expression}) || this.repositoryConfig[path].component;`;
  if (plugin.split(before).length !== 2) throw new Error(`Expected exactly one occurrence of ${before}`);
  plugin = plugin.replace(before, after);
}

// Exercise the real bundled plugin's preconfigure method with each package
// independently triggering a release, including a non-patch version. Verify
// the synthetic commit also has a valid component for conventional commits.
class ManifestPlugin {
  constructor(_github, targetBranch, repositoryConfig, logger) {
    this.github = _github;
    this.targetBranch = targetBranch;
    this.repositoryConfig = repositoryConfig;
    this.logger = logger;
  }
}
const logger = { info() {}, debug() {}, warn() {} };
const context = {
  plugin_1: { ManifestPlugin },
  commit_1: { parseConventionalCommits: (commits) => commits },
  factory_1: { buildStrategy: async (options) => options },
};
const LinkedVersions = vm.runInNewContext(`${plugin}\nLinkedVersions`, context);
const config = {
  core: { component: "ask", includeComponentInTag: false },
  tui: { component: "ask-tui", includeComponentInTag: true },
};
async function verify(trigger, version) {
  const strategies = {};
  const commits = { core: [], tui: [] };
  for (const path of ["core", "tui"]) {
    strategies[path] = {
      getComponent: async () => path === "core" ? "" : "ask-tui",
      buildReleasePullRequest: async () => path === trigger ? {
        version: { toString: () => version, compare: () => 0 },
      } : undefined,
    };
  }
  const instance = new LinkedVersions({}, "main", config, "ask", ["ask", "ask-tui"], { logger });
  const result = await instance.preconfigure(strategies, commits, {});
  for (const path of ["core", "tui"]) assert.equal(result[path].releaseAs, version);
  assert.equal(result.core.includeComponentInTag, false);
  const missing = trigger === "core" ? "tui" : "core";
  assert.match(commits[missing][0].message, new RegExp(`^chore\\(${config[missing].component}\\):`));
}

Promise.all([verify("core", "0.5.0"), verify("tui", "0.4.2")]).then(() => {
  fs.writeFileSync(file, original.slice(0, start) + plugin + original.slice(end));
  console.log("Linked-version matching patched and verified; tag naming unchanged.");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
