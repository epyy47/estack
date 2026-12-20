#!/usr/bin/env node
import { spawn } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// --- Constants ---
export const MAX_BYTES = 200 * 1024;
const MAX_BLOCKS = 12;
const DATA_DIR = '/tmp/whiteboard';
const BOARD = /^[A-Za-z0-9-]{1,64}$/;
const PAGE = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'page.html');

// --- Board ---
export const boardId = (sessionId) => (BOARD.test(sessionId ?? '') ? sessionId : 'default');
const pageUrl = (board) => `${pathToFileURL(PAGE).href}#${board}`;
const launcherHtml = (board) =>
	`<!doctype html><meta charset="utf-8"><title>Whiteboard</title><script>location.replace(${JSON.stringify(pageUrl(board))})</script>\n`;

// --- Validation ---
const fail = (message) => {
	throw new Error(message);
};
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isCell = (v) => v === null || typeof v === 'string' || typeof v === 'number';

function heading(block, at) {
	if (block.heading === undefined) return {};
	if (!isText(block.heading)) fail(`${at}.heading must be text`);
	return { heading: block.heading };
}

function validateBlock(block, at) {
	if (!block || typeof block !== 'object' || Array.isArray(block)) fail(`${at} must be an object`);
	if (block.type === 'table') {
		const { columns, rows } = block;
		if (!Array.isArray(columns) || columns.length === 0 || !columns.every(isText))
			fail(`${at}.columns must be a list of 1 or more texts`);
		if (!Array.isArray(rows)) fail(`${at}.rows must be a list`);
		rows.forEach((row, i) => {
			if (!Array.isArray(row) || row.length !== columns.length || !row.every(isCell))
				fail(`${at}.rows[${i}] must have ${columns.length} cells of text, number or null`);
		});
		return { type: 'table', ...heading(block, at), columns, rows };
	}
	if (block.type === 'html') {
		if (!isText(block.html)) fail(`${at}.html must be text`);
		return { type: 'html', ...heading(block, at), html: block.html };
	}
	if (block.type === 'note') {
		if (!isText(block.text)) fail(`${at}.text must be text`);
		return { type: 'note', ...heading(block, at), text: block.text };
	}
	fail(`${at}.type must be table, html or note`);
}

export function validate(input) {
	if (!input || typeof input !== 'object' || Array.isArray(input)) fail('the canvas must be an object');
	if (!isText(input.title)) fail('title must be text');
	if (!Array.isArray(input.blocks) || input.blocks.length === 0 || input.blocks.length > MAX_BLOCKS)
		fail(`blocks must be a list of 1 to ${MAX_BLOCKS} blocks`);
	const canvas = {
		title: input.title,
		blocks: input.blocks.map((block, i) => validateBlock(block, `blocks[${i}]`))
	};
	if (Buffer.byteLength(JSON.stringify(canvas)) > MAX_BYTES) fail('the canvas is larger than 200 KB');
	return canvas;
}

// --- Data file ---
function writeCanvas(canvas, dir, board) {
	const file = join(dir, `${board}.js`);
	const isNew = !existsSync(file);
	mkdirSync(dir, { recursive: true, mode: 0o700 });
	const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
	const draft = join(dir, `.${board}.${process.pid}`);
	writeFileSync(draft, `window.__whiteboard(${JSON.stringify({ id, ...canvas })});\n`, { mode: 0o600 });
	renameSync(draft, file);
	writeFileSync(join(dir, `${board}.html`), launcherHtml(board), { mode: 0o600 });
	return isNew;
}

function clearCanvas(dir, board) {
	rmSync(join(dir, `${board}.js`), { force: true });
	rmSync(join(dir, `${board}.html`), { force: true });
	if (existsSync(dir) && readdirSync(dir).length === 0) rmSync(dir, { recursive: true, force: true });
}

// --- Tab ---
function openTab(url) {
	const [command, args] =
		process.platform === 'darwin'
			? ['open', [url]]
			: process.platform === 'win32'
				? ['cmd', ['/c', 'start', '', url]]
				: ['xdg-open', [url]];
	spawn(command, args, { stdio: 'ignore', detached: true }).unref();
}

// --- Command ---
export function run(
	argv,
	stdin,
	{ dir = DATA_DIR, open = openTab, board = boardId(process.env.CLAUDE_CODE_SESSION_ID) } = {}
) {
	const unknown = argv.find((arg) => arg !== '--open' && arg !== '--done');
	if (unknown) fail(`unknown argument ${unknown}; use no argument, --open or --done`);
	const launcher = pathToFileURL(join(dir, `${board}.html`)).href;

	if (argv.includes('--done')) {
		clearCanvas(dir, board);
		return 'whiteboard cleared';
	}
	if (argv.includes('--open')) {
		if (!existsSync(join(dir, `${board}.js`))) fail('no canvas to show; send a canvas first');
		open(launcher);
		return 'tab opened';
	}

	if (stdin.trim() === '') fail('no canvas on stdin');
	let input;
	try {
		input = JSON.parse(stdin);
	} catch (error) {
		fail(`the canvas is not valid JSON: ${error.message}`);
	}
	const isNew = writeCanvas(validate(input), dir, board);
	if (isNew) open(launcher);
	return isNew ? 'canvas shown, tab opened' : 'canvas shown in the open tab';
}

// --- Entry ---
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const argv = process.argv.slice(2);
	const needsStdin = !argv.includes('--open') && !argv.includes('--done');
	try {
		console.log(run(argv, needsStdin ? readFileSync(0, 'utf8') : ''));
	} catch (error) {
		console.error(`whiteboard: ${error.message}`);
		process.exit(1);
	}
}
