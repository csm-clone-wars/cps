'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
	headerTemplate,
	includeGuard,
	mainSourceTemplate,
	normalizeName,
	projectFiles,
	sourceTemplate,
} = require('../src/core');

test('normalizes optional source and header extensions', () => {
	assert.equal(normalizeName('widget', '.c'), 'widget');
	assert.equal(normalizeName('widget.c', '.c'), 'widget');
	assert.equal(normalizeName('widget.h', '.h'), 'widget');
});

test('rejects empty names, traversal, separators, and mismatched extensions', () => {
	for (const input of ['', '  ', '../widget', 'part/name', 'a..b', 'widget.h']) {
		assert.throws(() => normalizeName(input, '.c'), { message: /Name|filename|file name/ });
	}
	assert.throws(() => normalizeName('widget.c', '.h'), /file name/);
});

test('builds safe include guards from the header filename', () => {
	assert.equal(includeGuard('widget-name.h'), 'CPS_WIDGET_NAME_H');
	assert.match(headerTemplate('widget name.h'), /^#ifndef CPS_WIDGET_NAME_H$/m);
});

test('source/header pairs include the header by filename only', () => {
	assert.match(sourceTemplate('widget.h'), /^#include "widget\.h"$/m);
	assert.equal(sourceTemplate(), '');
});

test('project files match the C11 scaffold specification', () => {
	const files = projectFiles();
	assert.match(files['src/main.c'], /int main\(void\)/);
	assert.match(files['src/main.c'], /Hello, world!/);
	assert.equal(mainSourceTemplate(), files['src/main.c']);
	assert.match(files.Makefile, /-std=c11 -Wall -Wextra -Wpedantic -Iinclude/);
	assert.match(files.Makefile, /mkdir -p build/);
	assert.equal(files['.gitignore'], 'build/\napp\n');
});
