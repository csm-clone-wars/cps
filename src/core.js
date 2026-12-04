'use strict';

const SOURCE_EXTENSION = '.c';
const HEADER_EXTENSION = '.h';

function normalizeName(input, expectedExtension) {
	if (typeof input !== 'string') {
		throw new Error('Name must be text.');
	}

	let name = input.trim();
	if (!name) {
		throw new Error('Name cannot be empty.');
	}

	const otherExtension = expectedExtension === SOURCE_EXTENSION
		? HEADER_EXTENSION
		: SOURCE_EXTENSION;
	if (name.toLowerCase().endsWith(otherExtension)) {
		throw new Error(`Use a ${expectedExtension} file name for this command.`);
	}

	if (name.toLowerCase().endsWith(expectedExtension)) {
		name = name.slice(0, -expectedExtension.length);
	}

	if (
		!name
		|| name === '.'
		|| name === '..'
		|| name.includes('..')
		|| /[\\/:"*?<>|\u0000-\u001f]/.test(name)
		|| /[. ]$/.test(name)
	) {
		throw new Error('Name contains invalid filename characters.');
	}

	return name;
}

function includeGuard(headerFilename) {
	const identifier = headerFilename
		.toUpperCase()
		.replace(/[^A-Z0-9]/g, '_');
	return `CPS_${identifier}`;
}

function sourceTemplate(headerFilename) {
	return headerFilename ? `#include "${headerFilename}"\n` : '';
}

function mainSourceTemplate() {
	return '#include <stdio.h>\n\nint main(void)\n{\n    printf("Hello, world!\\n");\n    return 0;\n}\n';
}

function headerTemplate(filename) {
	const guard = includeGuard(filename);
	return `#ifndef ${guard}\n#define ${guard}\n\n#endif /* ${guard} */\n`;
}

function projectFiles() {
	return {
		'src/main.c': mainSourceTemplate(),
		'Makefile': [
			'CC = gcc',
			'CFLAGS = -std=c11 -Wall -Wextra -Wpedantic -Iinclude',
			'',
			'SRC = $(wildcard src/*.c)',
			'TARGET = build/app',
			'',
			'all: $(TARGET)',
			'',
			'$(TARGET): $(SRC)',
			'\tmkdir -p build',
			'\t$(CC) $(CFLAGS) $(SRC) -o $(TARGET)',
			'',
			'clean:',
			'\trm -rf build',
			'',
			'.PHONY: all clean',
			'',
		].join('\n'),
		'.gitignore': 'build/\napp\n',
	};
}

module.exports = {
	HEADER_EXTENSION,
	SOURCE_EXTENSION,
	headerTemplate,
	includeGuard,
	mainSourceTemplate,
	normalizeName,
	projectFiles,
	sourceTemplate,
};
