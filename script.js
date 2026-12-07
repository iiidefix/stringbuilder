document.addEventListener('DOMContentLoaded', function() {
	"use strict";

	window.iiidefix = window.iiidefix || {};
	window.iiidefix.stringbuilder = window.iiidefix.stringbuilder || {};

	var headers = [], formulaE = [];
	var formulaFunctions = {
		f_func:    function()        { return Array.prototype.slice.call(arguments).join('; '); },

		f_abc:     function(n)       { return ((parseInt(n) - 1) % 26 + 10).toString(36); },
		f_casel:   function(s)       { return s.toLowerCase(); },
		f_caseu:   function(s)       { return s.toUpperCase(); },
		f_repeat:  function(v, t)    { return (new Array(parseInt(t) + 1)).join(v); },
		f_replace: function(t, o, n) { return t.split(o).join(n); },
		f_slice:   function(s, b, e) { return s.slice(b, e); },
		f_split:   function(s, t, i) { var a = s.split(t); return a[((i < 0) ? a.length : 0) + parseInt(i)]; },

		f_calc:    function(s)       { return eval("(" + s.replace(/[^0-9+\-*\/%()]/g, '') + ")"); },
		f_ceil:    function(x)       { return Math.ceil(x); },
		f_floor:   function(x)       { return Math.floor(x); },
		f_round:   function(x)       { return Math.round(x); },
		f_pad:     function(a, b)    { a = "" + a; return ("" + Math.pow(10, b) + a).slice(((b > a.length) ? -b : -a.length)); },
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
		var formulas = $$('table thead tr.formula td i').map(function(e, i) {
			if (!formulaE[i]) return '';
			var sec = "f_";// + Math.random().toString(36).substr(2, 5) + "_";
			var f = function() {};
			var func = "f = function(y, x) { return "+parseFormular(e.textContent.trim(), sec)+"; };";
			eval(func);
			return f.bind({}, formulaFunctions);
		});

		//do the magic
		$$('table tbody tr').forEach(function(tr, j) {
			var val = [];
			Array.from(tr.children).forEach(function(td, i) {
				val['!'] = j + 1;
				if (formulaE[i]) td.textContent = formulas[i](val).toString().trim();
				val.push(td.textContent);
			});
		});
	}
	window.iiidefix.stringbuilder.refreshTable = refreshTable;

	function parseFormular(formula, sec) {
		var form = formula + String.fromCharCode(0);
		var t = [], state = 0, value = "", argum = "", argnl = 0;
		var	STATE_EMPTY = 0,
			STATE_STRING = 1, STATE_NUMBER = 2,
			STATE_VARGLO = 3, STATE_VARLOC = 4,
			STATE_FUNNAM = 5, STATE_FUNARG = 6, STATE_FUNSEP = 7;
		for (var i = 0; i < form.length; i++) {
			if (form[i] == ';' && state != STATE_STRING && state != STATE_FUNARG) {//argument seperator
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_EMPTY;
				value = "";
				t.push([STATE_FUNSEP, ";"]);
			}
			else if (form[i] == '"' && state != STATE_STRING && state != STATE_FUNARG) {//string begin
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_STRING;
				value = "";
			}
			else if (form[i] == '"' && form[i-1] != '\\' && state == STATE_STRING) {//string end
				t.push([STATE_STRING, value]);
				state = STATE_EMPTY;
				value = "";
			}
			else if (form[i] == '#' && state != STATE_STRING && state != STATE_FUNARG) {//number
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_NUMBER;
				value = "";
			}
			else if (form[i] == '$' && state != STATE_STRING && state != STATE_FUNARG) {//globalvar
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_VARGLO;
				value = "";
			}
			else if (form[i] == '@' && state != STATE_STRING && state != STATE_FUNARG) {//localvar
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_VARLOC;
				value = "";
			}
			else if (form[i] == '%' && state != STATE_STRING && state != STATE_FUNARG) {//function
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_FUNNAM;
				value = "";
				argum = "";
			}
			else if (form[i] == '(' && state == STATE_FUNNAM) {//function arguments
				state = STATE_FUNARG;
				argum = "";
			}
			else if (form[i] == '(' && state == STATE_FUNARG) {//nested function arguments
				argnl++;
				argum += form[i];
			}
			else if (form[i] == ')' && state == STATE_FUNARG && argnl != 0) {//nested function arguments
				argnl--;
				argum += form[i];
			}
			else if (form[i] == ')' && state == STATE_FUNARG) {//function arguments end
				if (state != STATE_EMPTY) t.push([STATE_FUNNAM, value, argum]);
				state = STATE_EMPTY;
				value = "";
				argum = "";
			}
			else if (form[i] == String.fromCharCode(0)) {//end
				if (state == STATE_FUNARG) t.push([STATE_FUNNAM, value, argum]);
				else if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_EMPTY;
				value = "";
			}
			else if (state == STATE_FUNARG) {//function argument list
				argum += form[i];
			}
			else if (state == STATE_NUMBER) {//number
				if ("0123456789,.-".indexOf(form[i]) !== -1)
					value += form[i];
			}
			else {//everything else
				value += form[i];
			}
		}

		var func = '"';
		for (var i = 0; i < t.length; i++) {
			if (t[i][0] == STATE_STRING) {//string
				func += t[i][1];
			}
			else if (t[i][0] == STATE_NUMBER) {//number
				func += '"+'+t[i][1]+'+"';
			}
			else if (t[i][0] == STATE_VARGLO) {//global var
				var g = document.querySelector('[data-name="'+t[i][1].trim()+'"]');
				func += (g) ? g.textContent : "";
			}
			else if (t[i][0] == STATE_VARLOC) {//local var
				var q = headers.indexOf(t[i][1].trim());
				if (q != -1)
					func += '"+x['+q+']+"';
				if (t[i][1] == '!')
					func += '"+x[\'!\']+"';
			}
			else if (t[i][0] == STATE_FUNNAM) {//function
				func += '"+y.'+sec+t[i][1]+"("+parseFormular(t[i][2], sec)+')+"';
			}
			else if (t[i][0] == STATE_FUNSEP) {//function argument seperator
				func += '","';
			}
		}
		func += '"';
		func = func.replace(/^""\+/, '').replace(',""+', ',').replace('+""', '');//remove ""+ / +""
		return func;
	}
	window.iiidefix.stringbuilder.parseFormular = parseFormular;
});
