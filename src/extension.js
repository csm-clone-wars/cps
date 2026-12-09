'use strict';

const path = require('node:path');
const vscode = require('vscode');
const {
	CPP_HEADER_EXTENSION,
	CPP_SOURCE_EXTENSION,
	HEADER_EXTENSION,
	SOURCE_EXTENSION,
	headerTemplate,
	normalizeName,
	projectFiles,
	sourceTemplate,
} = require('./core');

function workspaceFolder() {
	const folders = vscode.workspace.workspaceFolders;
	if (!folders || folders.length === 0) {
		return undefined;
	}

	const activeUri = vscode.window.activeTextEditor?.document.uri;
	return (activeUri && vscode.workspace.getWorkspaceFolder(activeUri)) || folders[0];
}

function uriFor(folder, relativePath) {
	return vscode.Uri.joinPath(folder.uri, ...relativePath.split('/'));
}

async function exists(uri) {
	try {
		await vscode.workspace.fs.stat(uri);
		return true;
	} catch (error) {
		if (error && error.code === 'FileNotFound') {
			return false;
		}
		throw error;
	}
}

async function confirmOverwrite(message) {
	const choice = await vscode.window.showWarningMessage(
		message,
		{ modal: true },
		'Overwrite',
	);
	return choice === 'Overwrite';
}

async function writeProject(folder, language = 'c') {
	const targets = projectFiles(language);
	const mainSource = language === 'cpp' ? 'src/main.cpp' : 'src/main.c';
	const conflicts = ['src', 'build', 'include', 'Makefile', '.gitignore', mainSource];
	const found = [];
	for (const target of conflicts) {
		if (await exists(uriFor(folder, target))) {
			found.push(target);
		}
	}

	let mode = 'create';
	if (found.length > 0) {
		const choice = await vscode.window.showWarningMessage(
			`Project files already exist (${found.join(', ')}). Choose how to continue.`,
			{ modal: true },
			'Overwrite',
			'Merge',
		);
		if (!choice) {
			return;
		}
		mode = choice.toLowerCase();
	}

	for (const directory of ['src', 'build', 'include']) {
		await vscode.workspace.fs.createDirectory(uriFor(folder, directory));
	}

	for (const [relativePath, content] of Object.entries(targets)) {
		const target = uriFor(folder, relativePath);
		if (mode === 'merge' && await exists(target)) {
			if (relativePath === '.gitignore') {
				const current = new TextDecoder().decode(await vscode.workspace.fs.readFile(target));
				const lines = new Set(current.split(/\r?\n/));
				const additions = content
					.split(/\r?\n/)
					.filter((line) => line && !lines.has(line));
				if (additions.length > 0) {
					const separator = current && !current.endsWith('\n') ? '\n' : '';
					await vscode.workspace.fs.writeFile(
						target,
						new TextEncoder().encode(`${current}${separator}${additions.join('\n')}\n`),
					);
				}
			}
			continue;
		}
		await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(content));
	}
}

async function createFile(folder, relativePath, content) {
	const target = uriFor(folder, relativePath);
	if (await exists(target) && !(await confirmOverwrite(`${relativePath} already exists. Overwrite it?`))) {
		return;
	}

	const directory = path.posix.dirname(relativePath);
	await vscode.workspace.fs.createDirectory(uriFor(folder, directory));
	await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(content));
}

async function requestName(extension, prompt) {
	const input = await vscode.window.showInputBox({ prompt });
	if (input === undefined) {
		return undefined;
	}
	return normalizeName(input, extension);
}

async function createPair(folder, name, sourceExtension, headerExtension) {
	const headerFilename = `${name}${headerExtension}`;
	const sourcePath = `src/${name}${sourceExtension}`;
	const headerPath = `include/${headerFilename}`;
	const sourceUri = uriFor(folder, sourcePath);
	const headerUri = uriFor(folder, headerPath);
	if (
		(await exists(sourceUri) || await exists(headerUri))
		&& !(await confirmOverwrite('One or both files already exist. Overwrite them?'))
	) {
		return;
	}

	await vscode.workspace.fs.createDirectory(uriFor(folder, 'include'));
	await vscode.workspace.fs.createDirectory(uriFor(folder, 'src'));
	await vscode.workspace.fs.writeFile(headerUri, new TextEncoder().encode(headerTemplate(headerFilename)));
	await vscode.workspace.fs.writeFile(sourceUri, new TextEncoder().encode(sourceTemplate(headerFilename)));
}

async function reportErrors(operation) {
	try {
		await operation();
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		await vscode.window.showErrorMessage(`C Project Scaffold: ${message}`);
	}
}

async function runForWorkspace(action) {
	const folder = workspaceFolder();
	if (!folder) {
		await vscode.window.showErrorMessage('Open a workspace folder to use C Project Scaffold.');
		return;
	}
	await action(folder);
}

async function switchHeaderSource() {
	const editor = vscode.window.activeTextEditor;
	if (!editor) {
		return;
	}

	const folder = vscode.workspace.getWorkspaceFolder(editor.document.uri);
	if (!folder) {
		return;
	}

	const relative = path.relative(folder.uri.fsPath, editor.document.uri.fsPath);
	const parts = relative.split(path.sep);
	let targetRelative;
	if (parts.length === 2 && parts[0] === 'src' && parts[1].endsWith(SOURCE_EXTENSION)) {
		targetRelative = `include/${path.basename(parts[1], SOURCE_EXTENSION)}${HEADER_EXTENSION}`;
	} else if (parts.length === 2 && parts[0] === 'include' && parts[1].endsWith(HEADER_EXTENSION)) {
		targetRelative = `src/${path.basename(parts[1], HEADER_EXTENSION)}${SOURCE_EXTENSION}`;
	} else if (parts.length === 2 && parts[0] === 'src' && parts[1].endsWith(CPP_SOURCE_EXTENSION)) {
		targetRelative = `include/${path.basename(parts[1], CPP_SOURCE_EXTENSION)}${CPP_HEADER_EXTENSION}`;
	} else if (parts.length === 2 && parts[0] === 'include' && parts[1].endsWith(CPP_HEADER_EXTENSION)) {
		targetRelative = `src/${path.basename(parts[1], CPP_HEADER_EXTENSION)}${CPP_SOURCE_EXTENSION}`;
	} else {
		return;
	}

	const target = uriFor(folder, targetRelative);
	if (!(await exists(target))) {
		return;
	}

	const document = await vscode.workspace.openTextDocument(target);
	await vscode.window.showTextDocument(document, { preview: false });
}

function activate(context) {
	context.subscriptions.push(
		vscode.commands.registerCommand('cps.initProject', () => reportErrors(
			() => runForWorkspace(writeProject),
		)),
		vscode.commands.registerCommand('cps.initCppProject', () => reportErrors(
			() => runForWorkspace((folder) => writeProject(folder, 'cpp')),
		)),
		vscode.commands.registerCommand('cps.createSource', () => reportErrors(async () => {
			await runForWorkspace(async (folder) => {
				const name = await requestName(SOURCE_EXTENSION, 'Source file name (with or without .c)');
				if (name !== undefined) {
					await createFile(folder, `src/${name}${SOURCE_EXTENSION}`, sourceTemplate());
				}
			});
		})),
		vscode.commands.registerCommand('cps.createHeader', () => reportErrors(async () => {
			await runForWorkspace(async (folder) => {
				const name = await requestName(HEADER_EXTENSION, 'Header file name (with or without .h)');
				if (name !== undefined) {
					const filename = `${name}${HEADER_EXTENSION}`;
					await createFile(folder, `include/${filename}`, headerTemplate(filename));
				}
			});
		})),
		vscode.commands.registerCommand('cps.createPair', () => reportErrors(async () => {
			await runForWorkspace(async (folder) => {
				const name = await requestName(SOURCE_EXTENSION, 'Source and header name (with or without .c)');
				if (name === undefined) {
					return;
				}
				await createPair(folder, name, SOURCE_EXTENSION, HEADER_EXTENSION);
			});
		})),
		vscode.commands.registerCommand('cps.createCppSource', () => reportErrors(async () => {
			await runForWorkspace(async (folder) => {
				const name = await requestName(CPP_SOURCE_EXTENSION, 'C++ source file name (with or without .cpp)');
				if (name !== undefined) {
					await createFile(folder, `src/${name}${CPP_SOURCE_EXTENSION}`, sourceTemplate());
				}
			});
		})),
		vscode.commands.registerCommand('cps.createCppHeader', () => reportErrors(async () => {
			await runForWorkspace(async (folder) => {
				const name = await requestName(CPP_HEADER_EXTENSION, 'C++ header file name (with or without .hpp)');
				if (name !== undefined) {
					const filename = `${name}${CPP_HEADER_EXTENSION}`;
					await createFile(folder, `include/${filename}`, headerTemplate(filename));
				}
			});
		})),
		vscode.commands.registerCommand('cps.createCppPair', () => reportErrors(async () => {
			await runForWorkspace(async (folder) => {
				const name = await requestName(CPP_SOURCE_EXTENSION, 'C++ source and header name (with or without .cpp)');
				if (name !== undefined) {
					await createPair(folder, name, CPP_SOURCE_EXTENSION, CPP_HEADER_EXTENSION);
				}
			});
		})),
		vscode.commands.registerCommand('cps.switchHeaderSource', () => reportErrors(switchHeaderSource)),
	);
}

function deactivate() {}

module.exports = { activate, deactivate };
