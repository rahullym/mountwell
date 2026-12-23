// Runs before the Amplify build (npm run build:amplify). Fixes two problems in the Amplify adapter's bundle:
//
// 1. It copies the whole declared dependency tree of every package the server output names. EmDash and
//    @lingui/message-utils are already compiled into the server code and appear there only in strings and
//    comments, but their trees push the bundle to about 440 MB, over the 250 MB limit. Leave them out.
// 2. It copies every traced package to the top of node_modules, so two versions of one package get mixed
//    together (entities, htmlparser2, domhandler...) and the server fails with ERR_PACKAGE_PATH_NOT_EXPORTED.
//    Keep each file at the same nested path npm installed it at.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../node_modules/@aws-amplifygen3/adapter-astro/dist/adapter/compute_generator.js", import.meta.url);
const nested = (src) => `path.join(targetNodeModules, path.relative(path.join(this.appRoot, "node_modules"), ${src}))`;

const edits = [
	[
		'const isBuildTime = (pkg) => pkg === "astro" || pkg.startsWith("@aws-amplifygen3/");',
		'const isBuildTime = (pkg) => pkg === "astro" || pkg.startsWith("@aws-amplifygen3/") || ["emdash", "@lingui/message-utils"].includes(pkg);',
	],
	['const dest = path.join(targetNodeModules, pkg, ...inside.split("/"));', `const dest = ${nested("src")};`],
	['const manifestDest = path.join(targetNodeModules, pkg, "package.json");', ""],
	[
		'const manifestSrc = path.join(root, "package.json");',
		`const manifestSrc = path.join(root, "package.json"), manifestDest = ${nested("manifestSrc")};`,
	],
	['const dest = path.join(targetNodeModules, pkg, path.relative(root, file));', `const dest = ${nested("file")};`],
];

const MARK = "// patched by scripts/patch-amplify-adapter.mjs\n";
let source = readFileSync(file, "utf8");
if (!source.startsWith(MARK)) {
	for (const [before, after] of edits) {
		if (source.split(before).length !== 2)
			throw new Error(`patch-amplify-adapter: the adapter changed; check this patch against its new version (${before})`);
		source = source.replace(before, () => after);
	}
	writeFileSync(file, MARK + source);
}
