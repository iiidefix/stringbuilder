document.addEventListener('DOMContentLoaded', function() {
	"use strict";

	window.iiidefix = window.iiidefix || {};
	window.iiidefix.stringbuilder = window.iiidefix.stringbuilder || {};

	var headers = [], formulaE = [];
	function str(s) { return (s == null) ? "" : String(s); }
	var formulaFunctions = {
		func:    function()        { return Array.prototype.slice.call(arguments).join('; '); },

		abc:     function(n)       { return ((parseInt(n) - 1) % 26 + 10).toString(36); },
		casel:   function(s)       { return str(s).toLowerCase(); },
		caseu:   function(s)       { return str(s).toUpperCase(); },
		len:     function(s)       { return str(s).length; },
		regex:   function(s, p, r) { return str(s).replace(new RegExp(str(p), 'g'), str(r)); },
		repeat:  function(v, t)    { return (new Array(parseInt(t) + 1)).join(str(v)); },
		replace: function(t, o, n) { return str(t).split(str(o)).join(str(n)); },
		slice:   function(s, b, e) { return str(s).slice(b, e); },
		split:   function(s, t, i) { var a = str(s).split(str(t)); return a[((i < 0) ? a.length : 0) + parseInt(i)]; },
		trim:    function(s)       { return str(s).trim(); },

		if:      function(a, b, t, e) { return (str(a) === str(b)) ? t : e; },

		calc:    function(s)       { return calc(str(s)); },
		ceil:    function(x)       { return Math.ceil(x); },
		floor:   function(x)       { return Math.floor(x); },
		round:   function(x)       { return Math.round(x); },
		pad:     function(a, b)    { a = "" + a; return ("" + Math.pow(10, b) + a).slice(((b > a.length) ? -b : -a.length)); },
	};
	window.iiidefix.stringbuilder.formulaFunctions = formulaFunctions;

	// all elements matching a selector, as an array
	function $$(sel, root) {
		return Array.from((root || document).querySelectorAll(sel));
	}
	// n-th item of a list, negative n counts from the end
	function eq(list, n) {
		return list[(n < 0) ? list.length + n : n];
	}
	// delegated event handler: runs fn with `this` set to the matching element inside root
	function on(root, type, sel, fn) {
		root.addEventListener(type, function(e) {
			var el = e.target.closest && e.target.closest(sel);
			if (el && root.contains(el)) fn.call(el, e);
		});
		return root;
	}
	function setVal(el, v) {
		el.value = (v == null) ? "" : v;
		el.dispatchEvent(new Event('change', { bubbles: true }));
	}
	function blur(el) {
		el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
	}
	function elem(tag, attrs, text) {
		var el = document.createElement(tag);
		for (var k in attrs) el.setAttribute(k, attrs[k]);
		if (text != null) el.textContent = text;
		return el;
	}
	function formulaCell() {
		var td = elem('td');
		td.append(elem('input', { type: 'checkbox' }), elem('i', { contenteditable: "false" }));
		return td;
	}
	function emptyRow() {
		var tr = elem('tr');
		for (var i = 0; i < formulaE.length; i++) {
			tr.append(elem('td', { contenteditable: (!formulaE[i])?"plaintext-only":"false" }));
		}
		return tr;
	}

	var thead = document.querySelector('table thead'),
		tbody = document.querySelector('table tbody'),
		rows = tbody.rows,                                    // live list
		labels = thead.querySelector('tr.label').cells,       // live list
		formulaCells = thead.querySelector('tr.formula').cells, // live list
		raw = document.querySelector('#raw'),
		globalVars = document.querySelector('#globalVars'),
		globalVarList = document.querySelector('#globalVarList'),
		headersList = document.querySelector('#headersList'),
		rowList = document.querySelector('#rowList');

	on(thead, 'focusin', 'tr th', function() {
		var t = this.textContent.trim();
		window.setTimeout(function() { setVal(headersList, t); }, 2);
	});
	on(thead, 'focusout', 'tr th', function() {
		headers = Array.from(labels, function(e) {
			return e.textContent.trim();
		});

		updateSelects();

		var t = this.textContent.trim();
		window.setTimeout(function() { setVal(headersList, t); }, 1);
	});
	on(thead, 'click', 'input[type="checkbox"]', function() {
		var n = this.nextElementSibling;
		n.setAttribute('contenteditable', this.checked?"plaintext-only":"false");
		var i = this.parentElement.cellIndex;
		for (var tr of rows) {
			tr.cells[i]?.setAttribute('contenteditable', (!this.checked)?"plaintext-only":"false");
		}
		n.focus();

		refreshTable();
	});

	function selectRow() {
		setVal(rowList, this.sectionRowIndex + 1);
	}
	function selectColumn() {
		setVal(headersList, headers[this.cellIndex]);
	}
	on(tbody, 'focusin', 'tr td', selectColumn);
	on(tbody, 'focusin', 'tr', selectRow);
	on(tbody, 'click', 'tr td', selectColumn);
	on(tbody, 'click', 'tr', selectRow);

	var body = document.body;
	on(body, 'focusin', '[contenteditable]', function() {
		// window.setTimeout(function() { document.execCommand('selectAll',false,null); }, 1);
		const editableElement = this;
        const range = document.createRange();
        range.selectNodeContents(editableElement);

        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
	});
	on(body, 'focusout', '[contenteditable]', function() {
		this.textContent = this.textContent.trim();

		refreshTable();
	});
	on(body, 'focusin', '#globalVars > div', function() {
		globalVarList.value = this.dataset.name;
	});
	on(body, 'click', '.addGlobalVar', function() {
		var x = prompt('variable name');
		if (!x) return;
		var div = elem('div', { contenteditable: "plaintext-only", 'data-name': x });
		globalVars.append(div);
		div.focus();

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.renGlobalVar', function() {
		var g = document.querySelector('[data-name="'+globalVarList.value+'"]');
		if (!g) return;
		var x = prompt('variable name', g.dataset.name);
		if (!x) return;
		g.dataset.name = x;
		g.focus();

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.delGlobalVar', function() {
		$$('[data-name="'+globalVarList.value+'"]').forEach(function(e) { e.remove(); });

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.addColumn', function() {
		var n = headers.indexOf(headersList.value), p = this.dataset.loc;
		eq(labels, n)?.[p](elem('th', { contenteditable: "plaintext-only" }, 'new'));
		eq(formulaCells, n)?.[p](formulaCell());
		for (var tr of rows) {
			eq(tr.cells, n)?.[p](elem('td', { contenteditable: "plaintext-only" }));
		}
		n += (p == 'after') ? 1 : 0;

		updateSelects();
		refreshTable();
		eq(labels, n)?.focus();
	});
	on(body, 'click', '.delColumn', function() {
		if (headers.length == 1) return;
		var n = headers.indexOf(headersList.value);
		eq(labels, n)?.remove();
		eq(formulaCells, n)?.remove();
		for (var tr of rows) {
			eq(tr.cells, n)?.remove();
		}

		updateSelects();
		refreshTable();
		blur(labels[0]);
	});
	on(body, 'change', '#rowList', function() {
		$$('tr.sel', tbody).forEach(function(e) { e.classList.remove('sel'); });
		eq(rows, this.value - 1)?.classList.add('sel');
	});
	on(body, 'click', '.addRow', function() {
		var n = rowList.value - 1, p = this.dataset.loc;

		eq(rows, n)?.[p](emptyRow());

		updateSelects();
		refreshTable();
		n += (p == 'after') ? 2 : 1;
		window.setTimeout(function() { setVal(rowList, n); }, 2);
	});
	on(body, 'click', '.delRow', function() {
		if (rows.length == 1) return;
		var tr = tbody.querySelector('tr.sel');
		var i = (tr) ? tr.sectionRowIndex + 1 : 0;
		if (tr) tr.remove();
		if (i > rows.length) i = rows.length;

		updateSelects();
		refreshTable();
		window.setTimeout(function() { setVal(rowList, i); }, 1);
	});
	on(body, 'click', '.toRaw', function(e) {
		var n = headers.indexOf(headersList.value);
		var t = Array.from(rows, function(tr) {
			var td = eq(tr.cells, n);
			return (td) ? td.textContent : "";
		}).join("\n");
		raw.value = t.trim()+((e.shiftKey)?"\n":"");
	});
	on(body, 'click', '.fromRaw', function() {
		var n = headers.indexOf(headersList.value);
		var lines = raw.value.trim().split("\n");

		if (formulaE[n]) eq(formulaCells, n)?.querySelector('input').click();

		if (lines.length > rows.length) {
			var tr = emptyRow(), add = [];
			for (var i = rows.length; i < lines.length; i++) add.push(tr.cloneNode(true));
			tbody.append(...add);
		}

		window.setTimeout(function() {
			updateSelects();
			setVal(rowList, lines.length);
			headersList.value = headers[n];
		}, 1);

		Array.from(rows).forEach(function(tr, i) {
			var td = eq(tr.cells, n);
			if (td) td.textContent = (lines[i] || "").trim();
		});

		refreshTable();
	});
	on(body, 'click', '.save', function(e) {
		var o = { g: [], c: [] };
		o.g = $$('[data-name]', globalVars).map(function(g) {
			return {
				n: g.dataset.name,
				v: g.textContent.trim()
			};
		});

		o.c = Array.from(labels, function(th, i) {
			var td = formulaCells[i];
			var c = td.querySelector('input').checked;
			return {
				n: th.textContent.trim(),
				c: (c) ? 1 : 0,
				f: td.querySelector('i').textContent.trim(),
				r: (c) ? [] : Array.from(rows, function(tr) {
					var cell = tr.cells[i];
					return (cell) ? cell.textContent.trim() : "";
				})
			};
		});

		raw.value = JSON.stringify(o, undefined, ((e.shiftKey)?2:undefined));
	});
	on(body, 'click', '.load', function() {
		var o = { g: [], c: [] }, r = 1;
		try {
			Object.assign(o, JSON.parse(raw.value));
		}
		catch (e) {
			alert("not valid");
			return;
		}

		globalVars.replaceChildren(...o.g.map(function (e) {
			return elem('div', { contenteditable: "plaintext-only", 'data-name': e.n }, e.v);
		}));

		thead.querySelector('tr.label').replaceChildren(...o.c.map(function (e) {
			return elem('th', { contenteditable: "plaintext-only" }, e.n);
		}));
		thead.querySelector('tr.formula').replaceChildren(...o.c.map(function (e) {
			var td = formulaCell(), i = td.lastChild;
			i.textContent = e.f ?? "";
			if (e.c) {
				td.firstChild.checked = true;
				i.setAttribute('contenteditable', "plaintext-only");
			}
			r = (e.r.length > r) ? e.r.length : r;
			return td;
		}));

		var newRows = [];
		for ( var i = 0; i < r; i++) {
			var tr = elem('tr');
			tr.append(...o.c.map(function (e) {
				return elem('td', { contenteditable: (!e.c)?"plaintext-only":"false" }, e.r[i]);
			}));
			newRows.push(tr);
		}
		tbody.replaceChildren(...newRows);

		blur(eq(labels, -1));

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.copy', function() {
		navigator.clipboard.writeText(raw.value);
	});
	on(body, 'click', '.paste', function() {
		navigator.clipboard.readText().then(text => raw.value = text);
	});

	blur(eq(labels, -1));

	if (location.protocol != "https:") $$(".copy, .paste").forEach(function(e) { e.style.display = 'none'; });


	function updateSelects() {
		globalVarList.replaceChildren(...$$('[data-name]', globalVars).map(function(g) {
			return elem('option', {}, g.dataset.name);
		}));
		var last = globalVars.querySelector('[data-name]:last-child');
		setVal(globalVarList, (last) ? last.dataset.name : "");

		headersList.replaceChildren(...headers.map(function(h) {
			return elem('option', {}, h);
		}));
		headersList.value = headers[headers.length-1];

		rowList.replaceChildren(...Array.from(rows, function(tr, i) {
			return elem('option', {}, i + 1);
		}));
		setVal(rowList, rows.length);
	}

	function refreshTable() {
		formulaE = Array.from(formulaCells, function(td) {
			return td.querySelector('input').checked;
		});
		var globals = {};
		$$('[data-name]', globalVars).forEach(function(g) {
			globals[g.dataset.name] = g.textContent.trim();
		});
		var formulas = Array.from(formulaCells, function(td, i) {
			if (!formulaE[i]) return null;
			try {
				return parseFormula(td.querySelector('i').textContent.trim());
			}
			catch (err) {
				return err;
			}
		});

		//do the magic
		if (formulaE.indexOf(true) == -1) return;
		for (var j = 0; j < rows.length; j++) {
			var values = [], cells = rows[j].cells;
			for (var i = 0; i < cells.length; i++) {
				if (formulaE[i]) cells[i].textContent = runFormula(formulas[i], { values: values, col: i, row: j + 1, globals: globals });
				values.push(cells[i].textContent);
			}
		}
	}
	window.iiidefix.stringbuilder.refreshTable = refreshTable;

	function runFormula(terms, ctx) {
		try {
			if (terms instanceof Error) throw terms;
			return str(evaluate(terms, ctx)).trim();
		}
		catch (err) {
			return "#error: " + err.message;
		}
	}

	// Parses a formula into a list of terms. The terms are concatenated when evaluated.
	// Term types: str, num, col (@name), var ($name), fn (name(arg;arg)).
	function parseFormula(src) {
		var pos = 0;

		function fail(msg) {
			throw new Error(msg + " at position " + (pos + 1));
		}
		function skipSpace() {
			while (pos < src.length && /\s/.test(src[pos])) pos++;
		}
		function match(re) {
			var m = re.exec(src.slice(pos));
			if (m) pos += m[0].length;
			return m && m[0];
		}
		// name after @ or $: either {any text} or a run of characters without spaces and syntax characters
		function name() {
			if (src[pos] == '{') {
				var end = src.indexOf('}', pos);
				if (end == -1) fail('missing }');
				var n = src.slice(pos + 1, end);
				pos = end + 1;
				return n;
			}
			return match(/^[^\s"@$;(){}]+/) || fail('missing name');
		}
		function string() {
			var v = "";
			pos++;
			while (src[pos] != '"') {
				if (pos >= src.length) fail('missing closing "');
				if (src[pos] == '\\') pos++;
				v += src[pos++];
			}
			pos++;
			return { t: 'str', v: v };
		}
		function term() {
			var c = src[pos], m;
			if (c == '"') return string();
			if (c == '@') { pos++; return { t: 'col', n: name() }; }
			if (c == '$') { pos++; return { t: 'var', n: name() }; }
			if ((m = match(/^-?(\d+(\.\d+)?|\.\d+)/))) return { t: 'num', v: Number(m) };
			if ((m = match(/^[A-Za-z_]\w*/))) {
				skipSpace();
				if (src[pos] != '(') fail('missing ( after ' + m);
				pos++;
				var args = [];
				for (;;) {
					args.push(terms(';)'));
					if (src[pos] == ';') { pos++; continue; }
					if (src[pos] == ')') { pos++; break; }
					fail('missing ) after arguments of ' + m);
				}
				return { t: 'fn', n: m, args: args };
			}
			fail('unexpected "' + c + '"');
		}
		// reads terms until the end or one of the stop characters
		function terms(stop) {
			var list = [];
			for (;;) {
				skipSpace();
				if (pos >= src.length || stop.indexOf(src[pos]) != -1) return list;
				list.push(term());
			}
		}

		return terms('');
	}
	window.iiidefix.stringbuilder.parseFormula = parseFormula;

	// ctx: values (cells left of this one), col (index of this column), row (row number), globals (name -> value)
	function evaluate(terms, ctx) {
		var v = terms.map(function(t) {
			switch (t.t) {
				case 'str':
				case 'num':
					return t.v;
				case 'col':
					if (t.n == '!') return ctx.row;
					var i = headers.indexOf(t.n);
					if (i == -1) throw new Error('unknown column @' + t.n);
					if (i >= ctx.col) throw new Error('column @' + t.n + ' must be left of this column');
					return ctx.values[i];
				case 'var':
					if (!Object.hasOwn(ctx.globals, t.n)) throw new Error('unknown variable $' + t.n);
					return ctx.globals[t.n];
				case 'fn':
					if (!Object.hasOwn(formulaFunctions, t.n)) throw new Error('unknown function ' + t.n + '()');
					return formulaFunctions[t.n].apply(null, t.args.map(function(a) {
						return evaluate(a, ctx);
					}));
			}
		});
		if (v.length == 0) return undefined;
		return (v.length == 1) ? v[0] : v.map(str).join('');
	}

	// Calculates + - * / % with parentheses, without eval.
	function calc(s) {
		var tokens = s.replace(/\s+/g, '').match(/\d*\.?\d+|./g) || [], i = 0;

		function sum() {
			var v = product();
			while (tokens[i] == '+' || tokens[i] == '-') {
				var op = tokens[i++], r = product();
				v = (op == '+') ? v + r : v - r;
			}
			return v;
		}
		function product() {
			var v = factor();
			while (tokens[i] == '*' || tokens[i] == '/' || tokens[i] == '%') {
				var op = tokens[i++], r = factor();
				v = (op == '*') ? v * r : (op == '/') ? v / r : v % r;
			}
			return v;
		}
		function factor() {
			var t = tokens[i++];
			if (t == '-') return -factor();
			if (t == '+') return factor();
			if (t == '(') {
				var v = sum();
				if (tokens[i++] != ')') throw new Error('calc: missing )');
				return v;
			}
			if (/^[\d.]/.test(t || '')) return Number(t);
			throw new Error('calc: unexpected "' + (t || 'end') + '"');
		}

		var v = sum();
		if (i < tokens.length) throw new Error('calc: unexpected "' + tokens[i] + '"');
		return v;
	}
});
