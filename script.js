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
	function setVal(sel, v) {
		var el = document.querySelector(sel);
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

	var thead = document.querySelector('table thead');
	on(thead, 'focusin', 'tr th', function() {
		var t = this.textContent.trim();
		window.setTimeout(function() { setVal('.headersList', t); }, 2);
	});
	on(thead, 'focusout', 'tr th', function() {
		headers = $$('table thead tr th').map(function(e) {
			return e.textContent.trim();
		});

		updateSelects();

		var t = this.textContent.trim();
		window.setTimeout(function() { setVal('.headersList', t); }, 1);
	});
	on(thead, 'click', 'input[type="checkbox"]', function() {
		var n = this.nextElementSibling;
		n.setAttribute('contenteditable', this.checked?"plaintext-only":"false");
		var i = $$('table thead tr.formula td [type="checkbox"]').indexOf(this) + 1;
		$$('table tbody tr td:nth-child('+i+')').forEach(function(td) {
			td.setAttribute('contenteditable', (!this.checked)?"plaintext-only":"false");
		}, this);
		n.focus();

		refreshTable();
	});

	var tbody = document.querySelector('table tbody');
	function selectRow() {
		setVal('.rowList', $$('table tbody tr').indexOf(this) + 1);
	}
	function selectColumn() {
		var i = Array.prototype.indexOf.call(this.parentElement.children, this);
		setVal('.headersList', headers[i]);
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
		document.querySelector('.globalVarList').value = this.dataset.name;
	});
	on(body, 'click', '.addGlobalVar', function() {
		var x = prompt('variable name');
		if (!x) return;
		var div = elem('div', { contenteditable: "plaintext-only", 'data-name': x });
		document.querySelector('#globalVars').append(div);
		div.focus();

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.renGlobalVar', function() {
		var g = document.querySelector('[data-name="'+document.querySelector('#globalVarList').value+'"]');
		if (!g) return;
		var x = prompt('variable name', g.dataset.name);
		if (!x) return;
		g.dataset.name = x;
		g.focus();

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.delGlobalVar', function() {
		$$('[data-name="'+document.querySelector('#globalVarList').value+'"]').forEach(function(e) { e.remove(); });

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.addColumn', function() {
		var n = headers.indexOf(document.querySelector('#headersList').value), p = this.dataset.loc;
		eq($$('table thead tr.label th'), n)?.[p](elem('th', { contenteditable: "plaintext-only" }, 'new'));
		eq($$('table thead tr.formula td'), n)?.[p](formulaCell());
		$$('table tbody tr').forEach(function(tr) {
			eq(tr.children, n)?.[p](elem('td', { contenteditable: "plaintext-only" }));
		});
		n += (p == 'after') ? 1 : 0;

		updateSelects();
		refreshTable();
		eq($$('table thead tr.label th'), n)?.focus();
	});
	on(body, 'click', '.delColumn', function() {
		if (headers.length == 1) return;
		var n = headers.indexOf(document.querySelector('#headersList').value);
		eq($$('table thead tr.label th'), n)?.remove();
		eq($$('table thead tr.formula td'), n)?.remove();
		$$('table tbody tr').forEach(function(tr) {
			eq(tr.children, n)?.remove();
		});

		updateSelects();
		refreshTable();
		blur(document.querySelector('table thead tr.label th:first-child'));
	});
	on(body, 'change', '#rowList', function() {
		$$('table tbody tr.sel').forEach(function(e) { e.classList.remove('sel'); });
		eq($$('table tbody tr'), this.value - 1)?.classList.add('sel');
	});
	on(body, 'click', '.addRow', function() {
		var n = document.querySelector('#rowList').value - 1, p = this.dataset.loc;

		eq($$('table tbody tr'), n)?.[p](emptyRow());

		updateSelects();
		refreshTable();
		n += (p == 'after') ? 2 : 1;
		window.setTimeout(function() { setVal('#rowList', n); }, 2);
	});
	on(body, 'click', '.delRow', function() {
		if ($$('table tbody tr').length == 1) return;
		var tr = document.querySelector('table tbody tr.sel');
		var i = $$('table tbody tr').indexOf(tr) + 1;
		if (tr) tr.remove();
		if (i > $$('table tbody tr').length) i = $$('table tbody tr').length;

		updateSelects();
		refreshTable();
		window.setTimeout(function() { setVal('.rowList', i); }, 1);
	});
	on(body, 'click', '.toRaw', function(e) {
		var n = headers.indexOf(document.querySelector('#headersList').value), t = "";
		$$('table tbody tr').forEach(function(tr) {
			var td = eq(tr.children, n);
			t += ((td) ? td.textContent : "") + "\n";
		});
		document.querySelector('#raw').value = t.trim()+((e.shiftKey)?"\n":"");
	});
	on(body, 'click', '.fromRaw', function() {
		var n = headers.indexOf(document.querySelector('#headersList').value);
		var lines = document.querySelector('#raw').value.trim().split("\n");

		if (formulaE[n]) eq($$('table thead tr.formula td [type="checkbox"]'), n)?.click();

		var tr = (lines.length > $$('tbody tr').length) ? emptyRow() : elem('tr');
		while (lines.length > $$('tbody tr').length) {
			document.querySelector('table tbody').append(tr.cloneNode(true));
		}

		window.setTimeout(function() {
			updateSelects();
			setVal('.rowList', lines.length);
			document.querySelector('.headersList').value = headers[n];
		}, 1);

		$$('table tbody tr').forEach(function(tr, i) {
			var td = eq(tr.children, n);
			if (td) td.textContent = (lines[i] || "").trim();
		});

		refreshTable();
	});
	on(body, 'click', '.save', function(e) {
		var o = { g: [], c: [] };
		$$('#globalVars [data-name]').forEach(function(g) {
			o.g.push({
				n: g.dataset.name,
				v: g.textContent.trim()
			});
		});

		$$('table thead tr.label th').forEach(function(th, i) {
			var td = eq($$('table thead tr.formula td'), i);
			var c = td.querySelector('[type="checkbox"]').checked;
			o.c.push({
				n: th.textContent.trim(),
				c: (c) ? 1 : 0,
				f: td.querySelector('i').textContent.trim(),
				r: (c) ? [] : $$('table tbody tr').map(function(tr) {
					var cell = eq(tr.children, i);
					return (cell) ? cell.textContent.trim() : "";
				})
			});
		});

		document.querySelector('#raw').value = JSON.stringify(o, undefined, ((e.shiftKey)?2:undefined));
	});
	on(body, 'click', '.load', function() {
		var o = { g: [], c: [] }, r = 1;
		try {
			Object.assign(o, JSON.parse(document.querySelector('#raw').value));
		}
		catch (e) {
			alert("not valid");
			return;
		}

		document.querySelector('#globalVars').replaceChildren(...o.g.map(function (e) {
			return elem('div', { contenteditable: "plaintext-only", 'data-name': e.n }, e.v);
		}));

		var label = document.querySelector('table thead tr.label');
		var formula = document.querySelector('table thead tr.formula');
		label.replaceChildren();
		formula.replaceChildren();
		o.c.forEach(function (e) {
			label.append(elem('th', { contenteditable: "plaintext-only" }, e.n));
			var td = formulaCell();
			td.querySelector('i').textContent = e.f ?? "";
			formula.append(td);
			if (e.c) td.querySelector('input').click();
			r = (e.r.length > r) ? e.r.length : r;
		});

		var tb = document.querySelector('table tbody');
		tb.replaceChildren();
		for ( var i = 0; i < r; i++) {
			var tr = elem('tr');
			tr.append(...o.c.map(function (e) {
				return elem('td', { contenteditable: (!e.c)?"plaintext-only":"false" }, e.r[i]);
			}));
			tb.append(tr);
		}

		blur(document.querySelector('table thead th:last-child'));

		updateSelects();
		refreshTable();
	});
	on(body, 'click', '.copy', function() {
		navigator.clipboard.writeText(document.querySelector('#raw').value);
	});
	on(body, 'click', '.paste', function() {
		navigator.clipboard.readText().then(text => document.querySelector('#raw').value = text);
	});

	blur(document.querySelector('table thead tr th:last-child'));

	if (location.protocol != "https:") $$(".copy, .paste").forEach(function(e) { e.style.display = 'none'; });


	function updateSelects() {
		var gl = document.querySelector('.globalVarList');
		gl.replaceChildren(...$$('#globalVars [data-name]').map(function(g) {
			return elem('option', {}, g.dataset.name);
		}));
		var last = document.querySelector('#globalVars [data-name]:last-child');
		setVal('.globalVarList', (last) ? last.dataset.name : "");

		var hl = document.querySelector('.headersList');
		hl.replaceChildren(...headers.map(function(h) {
			return elem('option', {}, h);
		}));
		hl.value = headers[headers.length-1];

		var rl = document.querySelector('.rowList');
		rl.replaceChildren(...$$('table tbody tr').map(function(tr, i) {
			return elem('option', {}, i + 1);
		}));
		setVal('.rowList', $$('table tbody tr').length);
	}

	function refreshTable() {
		formulaE = $$('table thead tr.formula td [type="checkbox"]').map(function(e) {
			return e.checked;
		});
		var globals = {};
		$$('#globalVars [data-name]').forEach(function(g) {
			globals[g.dataset.name] = g.textContent.trim();
		});
		var formulas = $$('table thead tr.formula td i').map(function(e, i) {
			if (!formulaE[i]) return null;
			try {
				return parseFormula(e.textContent.trim());
			}
			catch (err) {
				return err;
			}
		});

		//do the magic
		$$('table tbody tr').forEach(function(tr, j) {
			var values = [];
			Array.from(tr.children).forEach(function(td, i) {
				if (formulaE[i]) td.textContent = runFormula(formulas[i], { values: values, col: i, row: j + 1, globals: globals });
				values.push(td.textContent);
			});
		});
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
