const fs = require("fs");
const path = require("path");
const log = require("./utils/log");

// Configuration
const CONFIG = {
	defaultVersion: "v1",
	projectRoot: path.resolve(__dirname, ".."),
	modulesDir: "src/app/modules",
	routesDir: "src/app/routes"
};

// Helpers
const toKebabCase = (str) =>
	str
		.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replace(/[_\s]+/g, "-")
		.toLowerCase();

const toCamelCase = (str) => toKebabCase(str).replace(/-([a-z])/g, (_, char) => char.toUpperCase());

const toPascalCase = (str) => {
	const camel = toCamelCase(str);
	return camel.charAt(0).toUpperCase() + camel.slice(1);
};

// Simple pluralization function
const pluralize = (word) => {
	const irregulars = {
		person: "people",
		man: "men",
		woman: "women",
		child: "children",
		tooth: "teeth",
		foot: "feet",
		mouse: "mice",
		goose: "geese",
		category: "categories",
		company: "companies",
		country: "countries",
		city: "cities",
		facility: "facilities",
		activity: "activities",
		priority: "priorities",
		delivery: "deliveries",
		inventory: "inventories",
		summary: "summaries",
		policy: "policies",
		story: "stories",
		agency: "agencies",
		analysis: "analyses",
		basis: "bases",
		crisis: "crises",
		diagnosis: "diagnoses",
		thesis: "theses"
	};

	// Check for irregular plurals first
	if (irregulars[word]) {
		return irregulars[word];
	}

	// Special cases for words ending in specific patterns
	if (
		word.endsWith("s") ||
		word.endsWith("sh") ||
		word.endsWith("ch") ||
		word.endsWith("x") ||
		word.endsWith("z")
	) {
		return `${word}es`;
	}

	if (word.endsWith("f")) {
		return `${word.slice(0, -1)}ves`;
	}

	if (word.endsWith("fe")) {
		return `${word.slice(0, -2)}ves`;
	}

	if (word.endsWith("y") && !"aeiou".includes(word[word.length - 2])) {
		return `${word.slice(0, -1)}ies`;
	}

	if (word.endsWith("o") && !"aeiou".includes(word[word.length - 2])) {
		return `${word}es`;
	}

	// Default: just add 's'
	return `${word}s`;
};

// Create plural kebab-case for URLs
const toPluralKebabCase = (str) => {
	const kebab = toKebabCase(str);
	const parts = kebab.split("-");
	const lastPart = parts[parts.length - 1];
	const pluralLastPart = pluralize(lastPart);

	return [...parts.slice(0, -1), pluralLastPart].join("-");
};

// Zod-based validation template
const generateValidation = (className) => `const { z } = require('zod');

const create${className}ZodSchema = z.object({
  body: z.object({
    // define fields here
  }),
});

module.exports = {
  create${className}ZodSchema,
};
`;

const generateModel = (className, fileBase) => {
	// Fix: Use camelCase for schema variable name to avoid invalid JavaScript identifiers
	const schemaVariableName = `${toCamelCase(fileBase)}Schema`;

	return `const mongoose = require('mongoose');
	const autopopulate = require('mongoose-autopopulate');


const ${schemaVariableName} = new mongoose.Schema(
  {
    // define fields here
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const ${className} = mongoose.model('${className}', ${schemaVariableName});

module.exports = ${className};
`;
};

const generateController = (className) => `const catchAsync = require('@src/shared/catchAsync');
const sendResponse = require('@src/shared/sendResponse');
const { StatusCodes } = require('http-status-codes');

// Get All
const get${className}s = catchAsync(async (req, res) => {
  // const result = await ${className}.find();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: '${className}s fetched successfully',
    data: [],
  });
});

module.exports = {
  get${className}s,
};
`;

const generateRoutes = (className, fileBase) => `const express = require('express');
const router = express.Router();
const {
  get${className}s,
} = require('./${fileBase}.controller');

// CRUD Routes
router.get('/', get${className}s);

module.exports = router;
`;

// Fix: Create default route file template
const generateDefaultRouteFile = (_version) => `const express = require('express');
const router = express.Router();

const moduleRoutes = [
  // Routes will be auto-injected here
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

module.exports = router;
`;

const injectToRoutes = (version, folderKebab, pluralUrlPath, fileBase) => {
	const routePath = path.join(CONFIG.projectRoot, CONFIG.routesDir, `${version}.js`);

	// Fix: Create route file if it doesn't exist
	if (!fs.existsSync(routePath)) {
		log.warn(`⚠️  Route file ${version}.js not found. Creating default route file...`);

		// Ensure routes directory exists
		const routesDir = path.dirname(routePath);
		if (!fs.existsSync(routesDir)) {
			fs.mkdirSync(routesDir, { recursive: true });
		}

		// Create default route file
		fs.writeFileSync(routePath, generateDefaultRouteFile(version));
		log.success(`✅ Created default route file: ${version}.js`);
	}

	let content = fs.readFileSync(routePath, "utf-8");

	const importLine = `const ${toCamelCase(
		fileBase
	)}Routes = require('../modules/${version}/${folderKebab}/${fileBase}.routes');`;
	// Use plural URL path for the route
	const routeObject = `  { path: '/${pluralUrlPath}', route: ${toCamelCase(fileBase)}Routes }`;

	// Add import if not exists
	if (!content.includes(importLine)) {
		const insertIndex = content.indexOf("const router = express.Router();");
		if (insertIndex === -1) {
			throw new Error("Could not find router declaration in route file");
		}
		content = `${content.slice(0, insertIndex) + importLine}\n${content.slice(insertIndex)}`;
	}

	// Add route to moduleRoutes array
	const routesArrayRegex = /const\s+moduleRoutes\s*=\s*\[(.*?)\];/s;
	const match = content.match(routesArrayRegex);
	if (match && !match[1].includes(routeObject)) {
		const currentRoutes = match[1].trim();
		const updatedRoutes = currentRoutes
			? `${currentRoutes},\n${routeObject}`
			: `\n${routeObject}\n`;
		content = content.replace(routesArrayRegex, `const moduleRoutes = [${updatedRoutes}];`);
	} else if (!match) {
		throw new Error("Could not find moduleRoutes array in route file");
	}

	fs.writeFileSync(routePath, content);
};

const generateModule = () => {
	const args = process.argv.slice(2);
	if (!args[0]) {
		log.error("❌ Usage: node src/scripts/generateModule.js <ModuleName> [v1|v2]");
		return;
	}

	const rawName = args[0];
	const versionArg = args[1] || CONFIG.defaultVersion;
	const version = versionArg.startsWith("v") ? versionArg : `v${versionArg}`;

	const folderKebab = toKebabCase(rawName);
	const fileBase = folderKebab;
	const className = toPascalCase(rawName);
	const pluralUrlPath = toPluralKebabCase(rawName);

	log.info(`🚀 Generating module: ${className}`);
	log.info(`📁 Folder: ${folderKebab}`);
	log.info(`🔗 URL Path: /${pluralUrlPath}`);
	log.info(`📋 Version: ${version}`);

	const modulePath = path.join(CONFIG.projectRoot, CONFIG.modulesDir, version, folderKebab);

	// Check if module already exists
	if (fs.existsSync(modulePath)) {
		log.error(`❌ Module '${folderKebab}' already exists at ${modulePath}`);
		return;
	}

	const files = [
		{
			name: `${fileBase}.controller.js`,
			content: generateController(className)
		},
		{
			name: `${fileBase}.model.js`,
			content: generateModel(className, fileBase)
		},
		{
			name: `${fileBase}.routes.js`,
			content: generateRoutes(className, fileBase)
		},
		{
			name: `${fileBase}.validation.js`,
			content: generateValidation(className)
		}
	];

	try {
		// Create module directory
		fs.mkdirSync(modulePath, { recursive: true });

		// Create files
		files.forEach((file) => {
			const filePath = path.join(modulePath, file.name);
			fs.writeFileSync(filePath, file.content);
			log.info(`📄 Created: ${file.name}`);
		});

		// Inject routes with plural URL path
		injectToRoutes(version, folderKebab, pluralUrlPath, fileBase);

		log.success(`✅ Module '${folderKebab}' generated successfully under ${version}`);
		log.info(`📍 Module path: ${modulePath}`);
		log.info(`🌐 API endpoint: /api/${version}/${pluralUrlPath}`);
	} catch (err) {
		log.error(`❌ ${err.message}`);

		// Rollback on error
		if (fs.existsSync(modulePath)) {
			fs.rmSync(modulePath, { recursive: true, force: true });
			log.error(`🧹 Rolled back folder: ${modulePath}`);
		}
		process.exit(1);
	}
};

generateModule();
