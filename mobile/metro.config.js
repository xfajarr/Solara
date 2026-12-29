const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const mobile = __dirname;
const shared = path.resolve(mobile, "../app");
const modules = path.join(mobile, "node_modules");

const config = getDefaultConfig(mobile);

function packageRules(name) {
  if (name === "isows" || name.startsWith("zustand")) return { unstable_enablePackageExports: false };
  if (name === "jose") return { unstable_conditionNames: ["browser"] };
  return {};
}

config.watchFolders = [shared];
config.resolver.nodeModulesPaths = [modules];
config.resolver.disableHierarchicalLookup = true;
config.resolver.resolveRequest = (context, name, platform) => {
  const target = name.startsWith("~/") ? path.join(shared, name.slice(2)) : name;
  const fromPackage = context.originModulePath.startsWith(modules + path.sep);
  return context.resolveRequest({ ...context, ...packageRules(name), disableHierarchicalLookup: !fromPackage }, target, platform);
};

module.exports = config;
