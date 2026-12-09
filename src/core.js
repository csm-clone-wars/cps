'use strict';

const SOURCE_EXTENSION = '.c';
const HEADER_EXTENSION = '.h';
const CPP_SOURCE_EXTENSION = '.cpp';
const CPP_HEADER_EXTENSION = '.hpp';

function normalizeName(input, expectedExtension) {
	if (typeof input !== 'string') {
		throw new Error('Name must be text.');
	}

	let name = input.trim();
	if (!name) {
		throw new Error('Name cannot be empty.');
	}

	const knownExtensions = [
		SOURCE_EXTENSION,
		HEADER_EXTENSION,
		CPP_SOURCE_EXTENSION,
		CPP_HEADER_EXTENSION,
	];
	const suppliedExtension = knownExtensions.find((extension) => name.toLowerCase().endsWith(extension));
	if (suppliedExtension && suppliedExtension !== expectedExtension) {
		throw new Error(`Use a ${expectedExtension} file name for this command.`);
	}

	if (suppliedExtension === expectedExtension) {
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

function mainCppSourceTemplate() {
	return '#include <iostream>\n\nint main()\n{\n    std::cout << "Hello, world!" << std::endl;\n    return 0;\n}\n';
}

function headerTemplate(filename) {
	const guard = includeGuard(filename);
	return `#ifndef ${guard}\n#define ${guard}\n\n#endif /* ${guard} */\n`;
}

function projectFiles(language = 'c') {
	if (language === 'cpp') {
		return {
			'src/main.cpp': mainCppSourceTemplate(),
			'Makefile': [
				'CXX = g++',
				'CXXFLAGS = -std=c++17 -Wall -Wextra -Wpedantic -Iinclude',
				'',
				'SRC = $(wildcard src/*.cpp)',
				'TARGET = build/app',
				'',
				'all: $(TARGET)',
				'',
				'$(TARGET): $(SRC)',
				'\tmkdir -p build',
				'\t$(CXX) $(CXXFLAGS) $(SRC) -o $(TARGET)',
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
	CPP_HEADER_EXTENSION,
	CPP_SOURCE_EXTENSION,
	HEADER_EXTENSION,
	SOURCE_EXTENSION,
	headerTemplate,
	includeGuard,
	mainCppSourceTemplate,
	mainSourceTemplate,
	normalizeName,
	projectFiles,
	sourceTemplate,
};
